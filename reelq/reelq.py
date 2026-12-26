#!/usr/bin/env python3
"""reelq: build order, approval queue and on-demand delivery for catchinguponai reels.
No LLM inside: it only stores state, talks to the Telegram queue bot, and starts
one Hermes build at a time.

Paper lifecycle (keyed by normalized DOI, so a paper is never redone):
  planned (ordered build list) -> building -> drafted -> queued -> sent
  drafted -> redo (note) -> planned at the front;  any -> dropped;  building -> failed

CLI (Hermes and you):
  reelq done                          every paper ever handled (for dedupe)
  reelq seen <id>                     exit 0 if handled (not dropped), 1 if new
  reelq plan <id> --title T [--front] add to the build list (front = build next)
  reelq front <id>                    move a planned paper to the front of the build list
  reelq draft <id> --mp4 F --cover F --caption-file F [--title T]   (Hermes, after a build)
  reelq fail <id> --reason R          (Hermes, if a build cannot be finished)
  reelq status
  reelq run                           queue bot + build worker (systemd)

Queue bot: buttons Get 1 / Get 3 / Status, and /get N. Drafts arrive with
Queue / Queue first / Redo / Drop. Each delivered reel has a "Put back" button.
"""
import argparse, json, os, re, sqlite3, sys, time, subprocess, shlex, threading
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
import requests

HOME = os.environ.get("REELQ_HOME", os.path.expanduser("~/reelq-data"))
DB = os.path.join(HOME, "reelq.db")
TZ = ZoneInfo(os.environ.get("REELQ_TZ", "Asia/Kolkata"))
TOKEN = os.environ.get("REELQ_TG_TOKEN", "")
CHAT = os.environ.get("REELQ_TG_CHAT_ID", "")
AUTOPOST_H = float(os.environ.get("REELQ_AUTOPOST_EVERY_H", "0"))   # 0 = off; 6 = every 6 hours
AUTOPOST_ANCHOR = os.environ.get("REELQ_AUTOPOST_ANCHOR", "09:00")  # first slot of the day; others every AUTOPOST_H hours
LOW_DAYS = float(os.environ.get("REELQ_LOW_DAYS", "3"))
LOW = int(os.environ.get("REELQ_LOW_QUEUE", "0")) or max(3, int(round(LOW_DAYS * (24 / AUTOPOST_H if AUTOPOST_H else 1))))
IG_API = os.environ.get("REELQ_IG_API", "https://graph.instagram.com/v21.0")   # graph.facebook.com for system-user tokens
BUILD_CMD = os.environ.get("REELQ_BUILD_CMD", os.path.expanduser("~/.local/bin/hermes") + " chat --oneshot -q")
BUILD_TIMEOUT = int(os.environ.get("REELQ_BUILD_TIMEOUT_MIN", "90")) * 60
BLOB_ACCOUNT = os.environ.get("REELQ_BLOB_ACCOUNT", "")
BLOB_CONTAINER = os.environ.get("REELQ_BLOB_CONTAINER", "reels")
API = f"https://api.telegram.org/bot{TOKEN}/"

def now(): return datetime.now(TZ)
def iso(d=None): return (d or now()).isoformat(timespec="seconds")

def norm_doi(s):
    s = s.strip()
    s = re.sub(r"^(https?://)?(dx\.)?doi\.org/", "", s, flags=re.I)
    s = re.sub(r"^doi:\s*", "", s, flags=re.I)
    m = re.search(r"arxiv\.org/(?:abs|pdf|html)/(\d{4}\.\d{4,5})", s, re.I) or \
        re.match(r"^(?:arxiv:)?(\d{4}\.\d{4,5})(?:v\d+)?$", s, re.I) or \
        re.match(r"^10\.48550/arxiv\.(\d{4}\.\d{4,5})", s, re.I)
    if m: return f"10.48550/arxiv.{m.group(1)}"
    return s.lower()

def db():
    os.makedirs(HOME, exist_ok=True)
    c = sqlite3.connect(DB, timeout=30, check_same_thread=False); c.row_factory = sqlite3.Row
    c.execute("""create table if not exists papers(doi text primary key, title text, status text,
        mp4 text, cover text, caption text, note text, msg_id integer,
        created text, updated text, queued_at text, posted_at text)""")
    cols = [r[1] for r in c.execute("pragma table_info(papers)")]
    for col, typ in [("prio", "real"), ("blob", "text"), ("build_started", "text"), ("pid", "integer"), ("tg_file", "text"), ("archived", "integer")]:
        if col not in cols: c.execute(f"alter table papers add column {col} {typ}")
    c.execute("create table if not exists kv(k text primary key, v text)")
    c.execute("update papers set status='sent' where status='posted'")
    if "REELQ_RUNNING" not in os.environ: pass
    c.commit(); return c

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

def get(c, doi): return c.execute("select rowid,* from papers where doi=?", (doi,)).fetchone()
def name(p): return p["title"] or p["doi"]

def edge_prio(c, status, front):
    r = c.execute(f"select {'min' if front else 'max'}(prio) m from papers where status=?", (status,)).fetchone()["m"]
    if r is None: return 0.0
    return r - 1 if front else r + 1

def planned(c): return c.execute("select rowid,* from papers where status='planned' order by prio").fetchall()
def queue(c): return c.execute("select rowid,* from papers where status='queued' order by prio").fetchall()
def building(c): return c.execute("select rowid,* from papers where status='building'").fetchone()

# ---------- blob ----------
def blob_upload(doi, files):
    if not BLOB_ACCOUNT: return ""
    from azure.identity import ManagedIdentityCredential
    from azure.storage.blob import BlobServiceClient, ContentSettings
    svc = BlobServiceClient(f"https://{BLOB_ACCOUNT}.blob.core.windows.net", credential=ManagedIdentityCredential())
    cont = svc.get_container_client(BLOB_CONTAINER)
    slug = re.sub(r"[^a-z0-9.]+", "-", doi.lower()).strip("-")
    types = {".mp4": "video/mp4", ".jpg": "image/jpeg", ".txt": "text/plain; charset=utf-8", ".json": "application/json"}
    for nm, path in files.items():
        if path and os.path.exists(path):
            with open(path, "rb") as f:
                cont.upload_blob(f"{slug}/{nm}", f, overwrite=True,
                                 content_settings=ContentSettings(content_type=types.get(os.path.splitext(nm)[1], "application/octet-stream")))
    return f"https://{BLOB_ACCOUNT}.blob.core.windows.net/{BLOB_CONTAINER}/{slug}/"

def blob_slug(doi): return re.sub(r"[^a-z0-9.]+", "-", doi.lower()).strip("-")

def blob_sas_url(doi, name, hours=3):
    """Short-lived read link (user delegation SAS, signed with the VM identity) so Instagram can fetch the file."""
    from azure.identity import ManagedIdentityCredential
    from azure.storage.blob import BlobServiceClient, generate_blob_sas, BlobSasPermissions
    from datetime import timezone
    svc = BlobServiceClient(f"https://{BLOB_ACCOUNT}.blob.core.windows.net", credential=ManagedIdentityCredential())
    t0 = datetime.now(timezone.utc) - timedelta(minutes=5); t1 = t0 + timedelta(hours=hours)
    key = svc.get_user_delegation_key(t0, t1)
    blob = f"{blob_slug(doi)}/{name}"
    sas = generate_blob_sas(BLOB_ACCOUNT, BLOB_CONTAINER, blob, user_delegation_key=key,
                            permission=BlobSasPermissions(read=True), start=t0, expiry=t1)
    return f"https://{BLOB_ACCOUNT}.blob.core.windows.net/{BLOB_CONTAINER}/{blob}?{sas}"

# ---------- instagram ----------
def ig_token(c):
    env = os.environ.get("REELQ_IG_TOKEN", "")
    if env and kv_get(c, "ig_token_src") != env[-12:]:      # a new token was pasted: adopt it
        kv_set(c, "ig_token", env); kv_set(c, "ig_token_src", env[-12:]); kv_set(c, "ig_token_refreshed", iso())
    return kv_get(c, "ig_token", "")

def ig_refresh(c):
    """Long-lived tokens last 60 days; refresh weekly."""
    tok = ig_token(c); last = kv_get(c, "ig_token_refreshed")
    if "graph.facebook.com" in IG_API or os.environ.get("REELQ_IG_TOKEN_NEVER_EXPIRES") == "1": return
    if not tok or (last and now() - datetime.fromisoformat(last) < timedelta(days=7)): return
    r = requests.get("https://graph.instagram.com/refresh_access_token", params={"grant_type": "ig_refresh_token", "access_token": tok}, timeout=30).json()
    if r.get("access_token"):
        kv_set(c, "ig_token", r["access_token"]); kv_set(c, "ig_token_refreshed", iso())
    else:
        say(f"⚠️ Instagram token refresh failed: {str(r)[:200]}. Run ig-connect with a new token.")
        kv_set(c, "ig_token_refreshed", iso())

def ig_post(c, p):
    """Publish one reel. Returns the permalink. Raises on failure."""
    tok = ig_token(c); uid = os.environ.get("REELQ_IG_USER_ID") or kv_get(c, "ig_user_id")
    if not tok or not uid: raise RuntimeError("Instagram is not connected (run ig-connect)")
    if not p["blob"]:
        url = blob_upload(p["doi"], {"reel.mp4": p["mp4"], "cover.jpg": p["cover"]}); upsert(c, p["doi"], blob=url)
    data = {"media_type": "REELS", "video_url": blob_sas_url(p["doi"], "reel.mp4"), "caption": p["caption"],
            "share_to_feed": "true", "access_token": tok}
    if p["cover"]: data["cover_url"] = blob_sas_url(p["doi"], "cover.jpg")
    r = requests.post(f"{IG_API}/{uid}/media", data=data, timeout=60).json()
    cid = r.get("id")
    if not cid: raise RuntimeError(f"create container: {r}")
    for _ in range(60):                                   # up to ~10 minutes of processing
        st = requests.get(f"{IG_API}/{cid}", params={"fields": "status_code,status", "access_token": tok}, timeout=30).json()
        if st.get("status_code") == "FINISHED": break
        if st.get("status_code") in ("ERROR", "EXPIRED"): raise RuntimeError(f"processing: {st}")
        time.sleep(10)
    else:
        raise RuntimeError("processing timed out")
    r = requests.post(f"{IG_API}/{uid}/media_publish", data={"creation_id": cid, "access_token": tok}, timeout=60).json()
    mid = r.get("id")
    if not mid: raise RuntimeError(f"publish: {r}")
    link = requests.get(f"{IG_API}/{mid}", params={"fields": "permalink", "access_token": tok}, timeout=30).json().get("permalink", "")
    return link or f"media id {mid}"

def slots_on(day):
    if not AUTOPOST_H: return []
    h, m = map(int, AUTOPOST_ANCHOR.split(":"))
    base = day.replace(hour=h, minute=m, second=0, microsecond=0) - timedelta(days=1)
    out, t = [], base
    while t < day.replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=1):
        if t.date() == day.date(): out.append(t)
        t += timedelta(hours=AUTOPOST_H)
    return out

def next_slot(after=None):
    after = after or now()
    for k in range(3):
        for s_ in slots_on(after + timedelta(days=k)):
            if s_ > after: return s_

POSTING = threading.Lock()

def post_job(doi, why):
    """Runs in a background thread so the bot keeps answering. One post at a time."""
    if not POSTING.acquire(blocking=False): return
    c = db()
    try:
        p = get(c, doi)
        if not p or p["status"] not in ("queued", "posting"): return
        upsert(c, doi, status="posting")
        try:
            link = ig_post(c, p)
            upsert(c, doi, status="sent", posted_at=iso())
            nx = next_slot() if AUTOPOST_H and kv_get(c, "paused") != "1" else None
            tail = f" Next auto-post {nx.strftime('%a %H:%M')}." if nx else ""
            say(f"✅ Posted {name(p)}{' (scheduled)' if why == 'auto' else ''}: {link}\n{len(queue(c))} left in the queue.{tail}")
        except Exception as e:
            upsert(c, doi, status="queued", prio=edge_prio(c, "queued", True))
            say(f"⚠️ Posting {name(p)} failed: {str(e)[:300]}\nIt's back at the front of the queue.")
    finally:
        POSTING.release()

def autopost(c):
    if not AUTOPOST_H or kv_get(c, "paused") == "1": return
    last = kv_get(c, "last_slot", "")
    due = [s_ for s_ in slots_on(now()) if s_ <= now() and s_.isoformat() > last and now() - s_ < timedelta(hours=1)]
    if not due:
        if not last and next_slot(): kv_set(c, "last_slot", (next_slot() - timedelta(hours=AUTOPOST_H)).isoformat())
        return
    kv_set(c, "last_slot", due[-1].isoformat())
    q = queue(c)
    if not q: say("⚠️ Posting time, but the queue is empty. Ask Hermes for papers."); return
    if POSTING.locked(): return
    threading.Thread(target=post_job, args=(q[0]["doi"], "auto"), daemon=True).start()

# ---------- telegram ----------
def tg(method, files=None, **data):
    if not TOKEN: print("[tg stub]", method, {k: str(v)[:90] for k, v in data.items()}); return {"message_id": 0}
    for k, v in list(data.items()):
        if isinstance(v, (dict, list)): data[k] = json.dumps(v)
    r = requests.post(API + method, data=data, files=files, timeout=180).json()
    if not r.get("ok"): raise RuntimeError(f"telegram {method}: {r}")
    return r["result"]

MENU = {"keyboard": [[{"text": "📤 Get 1 reel"}, {"text": "📤 Get more…"}], [{"text": "📋 Status"}, {"text": "❓ Help"}]], "resize_keyboard": True, "is_persistent": True}
COMMANDS = [{"command": "get", "description": "Get N reels to post, e.g. /get 2"}, {"command": "status", "description": "Queue, current build, build list"},
            {"command": "schedule", "description": "Next auto-post times"}, {"command": "pause", "description": "Pause auto-posting"},
            {"command": "resume", "description": "Resume auto-posting"}, {"command": "postnow", "description": "Post the next reel to Instagram now"},
            {"command": "help", "description": "What this bot does"}]
HELP = ("This is your reel queue.\n\n"
        "📤 Get 1 reel: sends the next ready reel with its caption, to post now.\n"
        "📤 Get more…: asks how many. Or send /get 3. If fewer are ready, you get what's there.\n"
        "↩️ Put back (under a sent reel): returns it to the front if you didn't post it.\n"
        "📋 Status: ready queue, what's building, and the build list in order.\n\n"
        "New drafts arrive here: ✅ Queue, ⏫ Queue first, 🔁 Redo (then type what to change), ❌ Drop.\n\n"
        "Auto-posting: the next queued reel goes to Instagram on schedule. /schedule, /pause, /resume, /postnow.\n\n"
        "To choose papers, discuss them, or rush one: talk to @catchinguponai_hermes_bot.")
def say(text, **kw):
    kw.setdefault("reply_markup", MENU)
    return tg("sendMessage", chat_id=CHAT, text=text, **kw)

def draft_buttons(rid):
    return {"inline_keyboard": [[{"text": "✅ Queue", "callback_data": f"q|{rid}"}, {"text": "⏫ Queue first", "callback_data": f"f|{rid}"}],
                                [{"text": "🔁 Redo", "callback_data": f"r|{rid}"}, {"text": "❌ Drop", "callback_data": f"d|{rid}"}]]}
def sent_buttons(rid): return {"inline_keyboard": [[{"text": "↩️ Put back in queue", "callback_data": f"b|{rid}"}]]}

def send_video(p, caption, markup=None):
    kw = {"chat_id": CHAT, "caption": caption[:1024], "supports_streaming": "true"}
    if markup: kw["reply_markup"] = markup
    if not TOKEN: return tg("sendVideo", **kw)
    with open(p["mp4"], "rb") as v:
        files = {"video": v}
        if p["cover"] and os.path.exists(p["cover"]): files["thumbnail"] = open(p["cover"], "rb")
        return tg("sendVideo", files=files, **kw)

# ---------- actions ----------
def deliver(c, n):
    q = queue(c)[:max(1, n)]
    if not q: say("The queue is empty. Ask Hermes for papers, or approve a draft."); return
    for p in q:
        send_video(p, p["caption"], sent_buttons(p["rowid"]))
        say(p["caption"])                       # plain text, easy to long-press and copy
        upsert(c, p["doi"], status="sent", posted_at=iso())
    left = len(queue(c))
    say(f"Sent {len(q)} reel(s){' (only ' + str(len(q)) + ' were queued)' if len(q) < n else ''}. {left} left in the queue.")

def status_text(c):
    b = building(c); pl = planned(c); q = queue(c)
    dr = c.execute("select count(*) n from papers where status='drafted'").fetchone()["n"]
    lines = [f"📦 Queue: {len(q)} ready"] + [f"   {i+1}. {name(p)}" for i, p in enumerate(q[:10])]
    lines += [f"🛠 Building: {name(b)}" if b else "🛠 Building: nothing"]
    lines += [f"🗂 Build list: {len(pl)}"] + [f"   {i+1}. {name(p)}" for i, p in enumerate(pl[:10])]
    if dr: lines.append(f"👀 Waiting for your approval: {dr}")
    if AUTOPOST_H:
        nx = next_slot()
        lines.append("⏸ Auto-posting paused" if kv_get(c, "paused") == "1" else f"⏰ Next auto-post: {nx.strftime('%a %H:%M') if nx else '-'} (every {AUTOPOST_H:g} h)")
    return "\n".join(lines)

def archive(c, p):
    """Copy an approved reel to the private Telegram archive channel (free, permanent)."""
    ch = kv_get(c, "archive_chat")
    if not ch or p["archived"]: return
    try:
        if p["tg_file"]:
            tg("sendVideo", chat_id=ch, video=p["tg_file"], caption=f"{p['caption']}\n\n{p['doi']}"[:1024])
        else:
            with open(p["mp4"], "rb") as v:
                tg("sendVideo", files={"video": v}, chat_id=ch, caption=f"{p['caption']}\n\n{p['doi']}"[:1024])
        upsert(c, p["doi"], archived=1)
    except Exception as e:
        print("archive:", e, flush=True)

def on_member(c, u):
    ch = u["chat"]
    if ch.get("type") == "channel" and u["new_chat_member"]["status"] == "administrator" and str(u["from"]["id"]) == CHAT:
        kv_set(c, "archive_chat", ch["id"])
        say(f"🗄 Archive connected: {ch.get('title')}. Every reel you approve is copied there.")
        for p in c.execute("select rowid,* from papers where status in ('queued','sent') and (archived is null or archived=0) and mp4 is not null").fetchall():
            if os.path.exists(p["mp4"]) or p["tg_file"]: archive(c, p)

def on_callback(c, cb):
    act, rid = cb["data"].split("|", 1)
    tg("answerCallbackQuery", callback_query_id=cb["id"])
    p = c.execute("select rowid,* from papers where rowid=?", (rid,)).fetchone()
    if not p: say("Unknown paper"); return
    doi = p["doi"]
    if act in ("q", "f"):
        upsert(c, doi, status="queued", queued_at=iso(), prio=edge_prio(c, "queued", act == "f"))
        archive(c, get(c, doi))
        pos = [r["doi"] for r in queue(c)].index(doi) + 1
        say(f"✅ Queued: {name(p)} (position {pos} of {len(queue(c))}).")
    elif act == "d":
        upsert(c, doi, status="dropped"); say(f"❌ Dropped: {name(p)}. It can be suggested again later.")
    elif act == "r":
        kv_set(c, "await_note", doi); say(f"🔁 What should change in {name(p)}? Reply with a note.")
    elif act == "b":
        upsert(c, doi, status="queued", prio=edge_prio(c, "queued", True)); say(f"↩️ {name(p)} is back at the front of the queue.")

def on_text(c, msg):
    t = (msg.get("text") or "").strip(); low = t.lower()
    m = re.match(r"^(?:/get|📤 get|get)\s*(\d+)?(?:\s*reels?)?$", low)
    if m: deliver(c, int(m.group(1) or 1)); return
    if low in ("/status", "status", "📋 status"): say(status_text(c)); return
    if low == "/pause": kv_set(c, "paused", "1"); say("⏸ Auto-posting paused. /resume to restart."); return
    if low == "/resume": kv_set(c, "paused", "0"); nx = next_slot(); say(f"▶️ Auto-posting on. Next post {nx.strftime('%a %d %b %H:%M') if nx else '-'}."); return
    if low == "/schedule":
        if not AUTOPOST_H: say("Auto-posting is off."); return
        nx = next_slot(); sl = [nx + timedelta(hours=AUTOPOST_H * i) for i in range(4)] if nx else []
        say(("⏸ Paused.\n" if kv_get(c, "paused") == "1" else "") + f"Posting every {AUTOPOST_H:g} h. Next: " + ", ".join(x.strftime("%a %H:%M") for x in sl)); return
    if low == "/postnow":
        if POSTING.locked(): say("⏳ Already posting a reel. I'll send the link when it's live."); return
        q = queue(c)
        if not q: say("The queue is empty. Approve a draft first."); return
        p = q[0]
        say(f"⏳ Posting {name(p)} to Instagram now. This takes 1 to 3 minutes; I'll send the link when it's live. {len(q)-1} left after this.")
        threading.Thread(target=post_job, args=(p["doi"], "manual"), daemon=True).start()
        return
    if low in ("/help", "/start", "help", "❓ help"): say(HELP); return
    if "get more" in low:
        kv_set(c, "await_count", "1"); say(f"How many reels? ({len(queue(c))} ready)"); return
    if kv_get(c, "await_count") == "1" and re.fullmatch(r"\d{1,2}", t):
        kv_set(c, "await_count", ""); deliver(c, int(t)); return
    doi = kv_get(c, "await_note")
    if doi:
        kv_set(c, "await_note", "")
        upsert(c, doi, status="planned", note=t, prio=edge_prio(c, "planned", True))
        say("Got it. It's at the front of the build list and will be rebuilt next."); return
    say("Use the buttons below, or /get N. To discuss papers, message Hermes.")

# ---------- build worker ----------
def build_prompt(p):
    note = f" Redo note from Ritikesh: {p['note']}." if p["note"] else ""
    return (f"Use the catchinguponai-reels skill. Build the reel for paper {p['doi']} ({p['title'] or ''}) end to end "
            f"in ~/reels, following ~/reel-kit/README.md exactly.{note} When it is exported and checked, run reelq draft for it. "
            f"If you cannot finish, run: reelq fail {p['doi']} --reason '<short reason>'. Do not ask questions; decide and continue.")

def sync_kit():
    """Pull the latest reel-kit and Hermes skill from GitHub before every build."""
    site = os.path.expanduser("~/site")
    try:
        subprocess.run(["git", "-C", site, "pull", "-q", "--ff-only"], timeout=120, check=False)
        src = os.path.join(site, "reelq", "skill", "SKILL.md")
        dst = os.path.expanduser("~/.hermes/skills/catchinguponai-reels/SKILL.md")
        if os.path.exists(src):
            os.makedirs(os.path.dirname(dst), exist_ok=True); open(dst, "w").write(open(src).read())
    except Exception as e:
        print("sync_kit:", e, flush=True)

def worker(c):
    b = building(c)
    if b:
        alive = b["pid"] and os.path.exists(f"/proc/{b['pid']}")
        started = datetime.fromisoformat(b["build_started"]) if b["build_started"] else now()
        if alive and now() - started > timedelta(seconds=BUILD_TIMEOUT):
            try: os.kill(b["pid"], 15)
            except Exception: pass
            alive = False
        if not alive:
            cur = get(c, b["doi"])
            if cur["status"] == "building":
                upsert(c, b["doi"], status="failed", pid=None)
                say(f"⚠️ Build for {name(b)} stopped without a draft. Ask Hermes to retry, or check ~/reels/build-logs.")
        return
    pl = planned(c)
    if not pl: return
    p = pl[0]
    sync_kit()
    os.makedirs(os.path.join(os.path.expanduser("~/reels"), "build-logs"), exist_ok=True)
    log = open(os.path.join(os.path.expanduser("~/reels/build-logs"), re.sub(r"[^a-z0-9.]+", "-", p["doi"]) + ".log"), "a")
    proc = subprocess.Popen(shlex.split(BUILD_CMD) + [build_prompt(p)], stdout=log, stderr=subprocess.STDOUT,
                            cwd=os.path.expanduser("~"), start_new_session=True)
    upsert(c, p["doi"], status="building", pid=proc.pid, build_started=iso())
    say(f"🛠 Started building: {name(p)}. {len(pl)-1} more in the build list.")

def low_alert(c):
    n = len(queue(c))
    if n > LOW: return
    last = kv_get(c, "last_alert")
    if last and now() - datetime.fromisoformat(last) < timedelta(days=1): return
    kv_set(c, "last_alert", iso())
    days = f" (about {n * AUTOPOST_H / 24:.1f} days of posts)" if AUTOPOST_H else ""
    say(f"⏳ Only {n} reel(s) left in the queue{days}. Message Hermes for the next papers.")

# ---------- CLI ----------
def cmd_seen(a):
    r = get(db(), norm_doi(a.doi)); print(r["status"] if r else "new"); sys.exit(0 if r and r["status"] != "dropped" else 1)

def cmd_done(a):
    for r in db().execute("select doi,status,title from papers order by created"): print(f'{r["doi"]}\t{r["status"]}\t{r["title"] or ""}')

def cmd_plan(a):
    c = db(); d = norm_doi(a.doi); r = get(c, d)
    if r and r["status"] not in ("dropped", "failed", "suggested"):
        if a.front and r["status"] == "planned": return cmd_front(a)
        print("already", r["status"]); sys.exit(1)
    upsert(c, d, title=a.title or (r["title"] if r else None), status="planned", note=None, prio=edge_prio(c, "planned", a.front))
    print("planned", d, "at front" if a.front else f"position {len(planned(c))}")

def cmd_front(a):
    c = db(); d = norm_doi(a.doi); r = get(c, d)
    if not r: sys.exit("unknown paper; use reelq plan <id> --front")
    st = r["status"]
    if st in ("planned", "queued"): upsert(c, d, prio=edge_prio(c, st, True)); print("moved to front of", st)
    else: print("cannot move; status is", st); sys.exit(1)

def cmd_draft(a):
    c = db(); d = norm_doi(a.doi); cap = open(a.caption_file).read().strip()
    for f in (a.mp4, a.cover):
        if f and not os.path.exists(f): sys.exit(f"missing {f}")
    upsert(c, d, blob=None, tg_file=None, mp4=os.path.abspath(a.mp4), cover=os.path.abspath(a.cover) if a.cover else None,   # never keep an older video's copy
           caption=cap, status="drafted", pid=None, **({"title": a.title} if a.title else {}))
    p = get(c, d)
    try:
        meta = os.path.join(os.path.dirname(os.path.abspath(a.mp4)), "reelq-meta.json")
        json.dump({k: p[k] for k in p.keys()}, open(meta, "w"), indent=1)
        url = blob_upload(d, {"reel.mp4": a.mp4, "cover.jpg": a.cover, "caption.txt": a.caption_file, "meta.json": meta})
        if url: upsert(c, d, blob=url); print("stored in blob:", url)
    except Exception as e:
        print("blob upload failed (draft still sent):", e)
    m = send_video(p, f"Draft: {name(p)}\n\n{cap}", draft_buttons(p["rowid"]))
    fid = (m.get("video") or {}).get("file_id")
    upsert(c, d, msg_id=m.get("message_id"), tg_file=fid); print("sent for approval", d)

def cmd_fail(a):
    c = db(); d = norm_doi(a.doi); r = get(c, d)
    upsert(c, d, status="failed", note=a.reason, pid=None); say(f"⚠️ Couldn't build {name(r) if r else d}: {a.reason}")

def cmd_record(a):
    """Mark a paper as already made (e.g. reels built before reelq existed) so it is never suggested again."""
    c = db(); d = norm_doi(a.doi)
    upsert(c, d, title=a.title, status=a.status, posted_at=iso()); print("recorded", d, a.status)

def cmd_status(a): print(status_text(db()))

def cmd_run(a):
    c = db(); off = int(kv_get(c, "offset", "0"))
    if not TOKEN or not CHAT: sys.exit("set REELQ_TG_TOKEN and REELQ_TG_CHAT_ID")
    print("reelq running", flush=True)
    c.execute("update papers set status='queued' where status='posting'"); c.commit()
    try: tg("setMyCommands", commands=COMMANDS)
    except Exception as e: print("setMyCommands:", e)
    if kv_get(c, "menu_v") != "4": say(HELP); kv_set(c, "menu_v", "4")
    while True:
        try:
            ups = requests.get(API + "getUpdates", params={"offset": off, "timeout": 30,
                               "allowed_updates": json.dumps(["message", "callback_query", "my_chat_member"])}, timeout=40).json().get("result", [])
            for u in ups:
                off = u["update_id"] + 1; kv_set(c, "offset", off)
                if "callback_query" in u and str(u["callback_query"]["message"]["chat"]["id"]) == CHAT: on_callback(c, u["callback_query"])
                elif "message" in u and str(u["message"]["chat"]["id"]) == CHAT: on_text(c, u["message"])
                elif "my_chat_member" in u: on_member(c, u["my_chat_member"])
            worker(c); autopost(c); low_alert(c); ig_refresh(c)
        except Exception as e:
            print("error:", e, flush=True); time.sleep(10)

def main():
    ap = argparse.ArgumentParser(); s = ap.add_subparsers(dest="cmd", required=True)
    x = s.add_parser("seen"); x.add_argument("doi"); x.set_defaults(f=cmd_seen)
    x = s.add_parser("done"); x.set_defaults(f=cmd_done)
    for nm in ("plan", "suggest"):
        x = s.add_parser(nm); x.add_argument("doi"); x.add_argument("--title"); x.add_argument("--front", action="store_true"); x.set_defaults(f=cmd_plan)
    x = s.add_parser("front"); x.add_argument("doi"); x.set_defaults(f=cmd_front)
    x = s.add_parser("draft"); x.add_argument("doi"); x.add_argument("--mp4", required=True); x.add_argument("--cover")
    x.add_argument("--caption-file", required=True); x.add_argument("--title"); x.set_defaults(f=cmd_draft)
    x = s.add_parser("fail"); x.add_argument("doi"); x.add_argument("--reason", default="unknown"); x.set_defaults(f=cmd_fail)
    x = s.add_parser("record"); x.add_argument("doi"); x.add_argument("--title"); x.add_argument("--status", default="sent"); x.set_defaults(f=cmd_record)
    x = s.add_parser("status"); x.set_defaults(f=cmd_status)
    x = s.add_parser("run"); x.set_defaults(f=cmd_run)
    a = ap.parse_args(); a.f(a)

if __name__ == "__main__": main()
