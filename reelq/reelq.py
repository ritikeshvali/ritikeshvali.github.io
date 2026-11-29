#!/usr/bin/env python3
"""reelq: reel queue for catchinguponai. No LLM inside, so it cannot drift.

SQLite keyed by normalized DOI (a paper is never redone). One Telegram bot for
approvals: each draft arrives with Queue / Redo / Drop buttons. At the posting
times the oldest queued reel is sent to you with its caption to post. Alerts
when the queue gets short.

CLI (used by Hermes or by hand):
  reelq.py seen <doi>                       exit 0 if already handled, 1 if new
  reelq.py done                             list every DOI ever handled
  reelq.py suggest <doi> --title T          record a suggestion
  reelq.py draft <doi> --mp4 F --cover F --caption-file F [--title T]
  reelq.py status                           counts and queue
  reelq.py run                              bot + scheduler loop (systemd)
"""
import argparse, json, os, re, sqlite3, sys, time, subprocess
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
import requests

HOME = os.environ.get("REELQ_HOME", os.path.expanduser("~/reelq-data"))
DB = os.path.join(HOME, "reelq.db")
TZ = ZoneInfo(os.environ.get("REELQ_TZ", "Asia/Kolkata"))
POST_TIMES = [t.strip() for t in os.environ.get("REELQ_POST_TIMES", "19:00").split(",") if t.strip()]
TOKEN = os.environ.get("REELQ_TG_TOKEN", "")
CHAT = os.environ.get("REELQ_TG_CHAT_ID", "")
REDO_CMD = os.environ.get("REELQ_REDO_CMD", "")   # gets DOI and note as args
ALERT_DAYS = int(os.environ.get("REELQ_ALERT_DAYS", "3"))
BLOB_ACCOUNT = os.environ.get("REELQ_BLOB_ACCOUNT", "")   # uses the VM's managed identity
BLOB_CONTAINER = os.environ.get("REELQ_BLOB_CONTAINER", "reels")
API = f"https://api.telegram.org/bot{TOKEN}/"

def now(): return datetime.now(TZ)
def iso(d=None): return (d or now()).isoformat(timespec="seconds")

def norm_doi(s):
    s = s.strip()
    s = re.sub(r"^(https?://)?(dx\.)?doi\.org/", "", s, flags=re.I)
    s = re.sub(r"^doi:\s*", "", s, flags=re.I)
    m = re.search(r"arxiv\.org/(?:abs|pdf)/(\d{4}\.\d{4,5})", s, re.I) or \
        re.match(r"^(?:arxiv:)?(\d{4}\.\d{4,5})(?:v\d+)?$", s, re.I) or \
        re.match(r"^10\.48550/arxiv\.(\d{4}\.\d{4,5})", s, re.I)
    if m: return f"10.48550/arxiv.{m.group(1)}"
    return s.lower()

def db():
    os.makedirs(HOME, exist_ok=True)
    c = sqlite3.connect(DB); c.row_factory = sqlite3.Row
    c.execute("""create table if not exists papers(doi text primary key, title text, status text,
        mp4 text, cover text, caption text, note text, msg_id integer,
        created text, updated text, queued_at text, posted_at text)""")
    c.execute("create table if not exists kv(k text primary key, v text)")
    return c

def kv_get(c, k, d=None):
    r = c.execute("select v from kv where k=?", (k,)).fetchone(); return r["v"] if r else d
def kv_set(c, k, v): c.execute("insert or replace into kv values(?,?)", (k, str(v))); c.commit()

def upsert(c, doi, **f):
    f["updated"] = iso()
    if c.execute("select 1 from papers where doi=?", (doi,)).fetchone():
        c.execute("update papers set " + ",".join(f"{k}=?" for k in f) + " where doi=?", (*f.values(), doi))
    else:
        f.setdefault("created", iso()); f["doi"] = doi
        c.execute("insert into papers(" + ",".join(f) + ") values(" + ",".join("?" * len(f)) + ")", tuple(f.values()))
    c.commit()

# ---------- blob ----------
def blob_upload(doi, files):
    """Upload files to <container>/<doi-slug>/ and return the folder URL (or '' if not configured)."""
    if not BLOB_ACCOUNT: return ""
    from azure.identity import ManagedIdentityCredential
    from azure.storage.blob import BlobServiceClient, ContentSettings
    svc = BlobServiceClient(f"https://{BLOB_ACCOUNT}.blob.core.windows.net", credential=ManagedIdentityCredential())
    cont = svc.get_container_client(BLOB_CONTAINER)
    slug = re.sub(r"[^a-z0-9.]+", "-", doi.lower()).strip("-")
    types = {".mp4": "video/mp4", ".jpg": "image/jpeg", ".txt": "text/plain; charset=utf-8", ".json": "application/json"}
    for name, path in files.items():
        if path and os.path.exists(path):
            with open(path, "rb") as f:
                cont.upload_blob(f"{slug}/{name}", f, overwrite=True,
                                 content_settings=ContentSettings(content_type=types.get(os.path.splitext(name)[1], "application/octet-stream")))
    return f"https://{BLOB_ACCOUNT}.blob.core.windows.net/{BLOB_CONTAINER}/{slug}/"

# ---------- telegram ----------
def tg(method, files=None, **data):
    if not TOKEN: print("[tg stub]", method, {k: str(v)[:80] for k, v in data.items()}); return {"message_id": 0}
    for k, v in list(data.items()):
        if isinstance(v, (dict, list)): data[k] = json.dumps(v)
    r = requests.post(API + method, data=data, files=files, timeout=120).json()
    if not r.get("ok"): raise RuntimeError(f"telegram {method}: {r}")
    return r["result"]

def say(text, **kw): return tg("sendMessage", chat_id=CHAT, text=text, **kw)

def buttons(rid):  # rowid keeps callback_data under Telegram's 64-byte limit
    return {"inline_keyboard": [[{"text": "✅ Queue", "callback_data": f"q|{rid}"},
                                 {"text": "🔁 Redo", "callback_data": f"r|{rid}"},
                                 {"text": "❌ Drop", "callback_data": f"d|{rid}"}]]}

def send_video(p, caption, markup=None):
    kw = {"chat_id": CHAT, "caption": caption[:1024], "supports_streaming": "true"}
    if markup: kw["reply_markup"] = markup
    if not TOKEN: return tg("sendVideo", **kw)
    with open(p["mp4"], "rb") as v:
        files = {"video": v}
        if p["cover"] and os.path.exists(p["cover"]): files["thumbnail"] = open(p["cover"], "rb")
        return tg("sendVideo", files=files, **kw)

# ---------- commands ----------
def cmd_seen(a):
    c = db(); r = c.execute("select status from papers where doi=?", (norm_doi(a.doi),)).fetchone()
    print(r["status"] if r else "new"); sys.exit(0 if r and r["status"] != "dropped" else 1)

def cmd_done(a):
    for r in db().execute("select doi,status,title from papers order by created"): print(f'{r["doi"]}\t{r["status"]}\t{r["title"] or ""}')

def cmd_suggest(a):
    c = db(); d = norm_doi(a.doi)
    r = c.execute("select status from papers where doi=?", (d,)).fetchone()
    if r and r["status"] != "dropped": print("already", r["status"]); sys.exit(1)
    upsert(c, d, title=a.title, status="suggested"); print("suggested", d)

def cmd_draft(a):
    c = db(); d = norm_doi(a.doi)
    cap = open(a.caption_file).read().strip()
    for f in (a.mp4, a.cover):
        if f and not os.path.exists(f): sys.exit(f"missing {f}")
    upsert(c, d, mp4=os.path.abspath(a.mp4), cover=os.path.abspath(a.cover) if a.cover else None,
           caption=cap, status="drafted", **({"title": a.title} if a.title else {}))
    p = c.execute("select rowid,* from papers where doi=?", (d,)).fetchone()
    m = send_video(p, f"Draft: {p['title'] or d}\n\n{cap}", buttons(p["rowid"]))
    upsert(c, d, msg_id=m.get("message_id")); print("sent for approval", d)
    try:
        meta = os.path.join(os.path.dirname(os.path.abspath(a.mp4)), "reelq-meta.json")
        json.dump({k: p[k] for k in p.keys()}, open(meta, "w"), indent=1)
        url = blob_upload(d, {"reel.mp4": a.mp4, "cover.jpg": a.cover, "caption.txt": a.caption_file, "meta.json": meta})
        if url: upsert(c, d, note=(p["note"] or "")); print("stored in blob:", url)
    except Exception as e:
        print("blob upload failed (draft still sent):", e)

def queue(c): return c.execute("select * from papers where status='queued' order by queued_at").fetchall()

def cmd_status(a):
    c = db()
    for r in c.execute("select status,count(*) n from papers group by status"): print(r["status"], r["n"])
    print("queue:", [r["title"] or r["doi"] for r in queue(c)])
    print("next slot:", next_slot().strftime("%a %d %b %H:%M"))

# ---------- scheduler ----------
def slots_on(day):
    out = []
    for t in POST_TIMES:
        h, m = map(int, t.split(":")); out.append(day.replace(hour=h, minute=m, second=0, microsecond=0))
    return sorted(out)

def next_slot(after=None):
    after = after or now()
    for k in range(0, 3):
        for s in slots_on(after + timedelta(days=k)):
            if s > after: return s

def days_left(c):
    return len(queue(c)) / max(1, len(POST_TIMES))

def post_due(c):
    last = kv_get(c, "last_slot")
    due = [s for s in slots_on(now()) if s <= now() and (not last or s.isoformat() > last)]
    if not due: return
    kv_set(c, "last_slot", due[-1].isoformat())
    q = queue(c)
    if not q:
        say("⚠️ Posting time, but the queue is empty. Ask Hermes for papers."); return
    p = q[0]
    send_video(p, p["caption"])
    say(f"📤 Post this now on Instagram (turn on the AI info label).\n{len(q)-1} left in the queue.")
    upsert(c, p["doi"], status="posted", posted_at=iso())

def alerts(c):
    dl = days_left(c)
    if dl > ALERT_DAYS: return
    last = kv_get(c, "last_alert"); gap = timedelta(hours=6) if dl <= 1 else timedelta(days=1)
    if last and now() - datetime.fromisoformat(last) < gap: return
    kv_set(c, "last_alert", iso())
    say(f"⏳ Queue is short: {len(queue(c))} reel(s), about {dl:.1f} day(s). Ask Hermes for the next papers.")

def on_callback(c, cb):
    act, rid = cb["data"].split("|", 1)
    tg("answerCallbackQuery", callback_query_id=cb["id"])
    p = c.execute("select * from papers where rowid=?", (rid,)).fetchone()
    if not p: say("Unknown paper"); return
    doi = p["doi"]
    if act == "q":
        upsert(c, doi, status="queued", queued_at=iso())
        say(f"✅ Queued: {p['title'] or doi}. {len(queue(c))} in queue, next slot {next_slot().strftime('%a %H:%M')}.")
    elif act == "d":
        upsert(c, doi, status="dropped"); say(f"❌ Dropped: {p['title'] or doi}.")
    elif act == "r":
        kv_set(c, "await_note", doi); say(f"🔁 What should change in {p['title'] or doi}? Reply with a note.")

def on_text(c, msg):
    t = (msg.get("text") or "").strip()
    if t in ("/status", "status"):
        q = queue(c); say(f"{len(q)} queued ({days_left(c):.1f} days). Next slot {next_slot().strftime('%a %d %b %H:%M')}.\n" + "\n".join(f"• {r['title'] or r['doi']}" for r in q)); return
    doi = kv_get(c, "await_note")
    if doi:
        kv_set(c, "await_note", ""); upsert(c, doi, status="redo", note=t)
        if REDO_CMD:
            subprocess.Popen([*REDO_CMD.split(), doi, t]); say("Sent to Hermes to rebuild. The new draft will come here.")
        else:
            say(f"Noted. Ask Hermes: redo {doi} with: {t}")

def cmd_run(a):
    c = db(); off = int(kv_get(c, "offset", "0"))
    if not TOKEN or not CHAT: sys.exit("set REELQ_TG_TOKEN and REELQ_TG_CHAT_ID")
    print("reelq running; slots", POST_TIMES, flush=True)
    while True:
        try:
            ups = requests.get(API + "getUpdates", params={"offset": off, "timeout": 50}, timeout=60).json().get("result", [])
            for u in ups:
                off = u["update_id"] + 1; kv_set(c, "offset", off)
                if "callback_query" in u and str(u["callback_query"]["message"]["chat"]["id"]) == CHAT: on_callback(c, u["callback_query"])
                elif "message" in u and str(u["message"]["chat"]["id"]) == CHAT: on_text(c, u["message"])
            post_due(c); alerts(c)
        except Exception as e:
            print("error:", e, flush=True); time.sleep(10)

def main():
    ap = argparse.ArgumentParser(); s = ap.add_subparsers(dest="cmd", required=True)
    x = s.add_parser("seen"); x.add_argument("doi"); x.set_defaults(f=cmd_seen)
    x = s.add_parser("done"); x.set_defaults(f=cmd_done)
    x = s.add_parser("suggest"); x.add_argument("doi"); x.add_argument("--title"); x.set_defaults(f=cmd_suggest)
    x = s.add_parser("draft"); x.add_argument("doi"); x.add_argument("--mp4", required=True); x.add_argument("--cover")
    x.add_argument("--caption-file", required=True); x.add_argument("--title"); x.set_defaults(f=cmd_draft)
    x = s.add_parser("status"); x.set_defaults(f=cmd_status)
    x = s.add_parser("run"); x.set_defaults(f=cmd_run)
    a = ap.parse_args(); a.f(a)

if __name__ == "__main__": main()
