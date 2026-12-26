#!/usr/bin/env python3
"""usage: forget-old-video.py <arXiv id or DOI>
Clears the saved Azure copy of a paper's reel, so the bot uploads the current video before posting."""
import os, sqlite3, sys
f = os.path.join(os.environ.get("REELQ_HOME") or os.path.expanduser("~/reelq-data"), "reelq.db")
c = sqlite3.connect(f, timeout=30); i = sys.argv[1].lower(); doi = i if "/" in i or ":" in i else "10.48550/arxiv." + i
with c: n = c.execute("update papers set blob=null, tg_file=null where doi=?", (doi,)).rowcount
print("cleared" if n else "nothing saved for", doi)
