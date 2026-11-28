#!/usr/bin/env python3
"""Build a reel HTML from a paper folder.
usage: python3 build.py <paper_dir>
paper_dir holds: reg.js paperfn.js scenes.js n.json meta.json
Writes <paper_dir>/<name>-reel.html and <paper_dir>/chk.cjs (script body, for `node --check`)."""
import re, sys, os, json
KIT = os.path.dirname(os.path.abspath(__file__))
D = os.path.abspath(sys.argv[1])
meta = json.load(open(os.path.join(D, 'meta.json')))
E = open(os.path.join(KIT, 'engine.html')).read()
rd = lambda p: open(p).read()
parts = [rd(os.path.join(KIT, 'parts', 'head.js')), rd(os.path.join(D, 'reg.js')), rd(os.path.join(KIT, 'parts', 'view.js')),
         rd(os.path.join(KIT, 'parts', 'helpers.js')), rd(os.path.join(D, 'paperfn.js')), rd(os.path.join(KIT, 'parts', 'shared.js')), rd(os.path.join(D, 'scenes.js'))]
mid = ''.join(parts)
a = E.index('/* ---------- cue-synced timing'); b = E.index('const LEG = ')
leg = ', '.join("['%s', C.%s]" % (l, r) for l, r in meta['leg'])
out = E[:a] + mid + 'const LEG = [' + leg + '];\n' + E[b + E[b:].index('\n') + 1:]
out = out.replace('PPO Paper Reel', meta['title'])
out = re.sub(r'<p>Schulman[^<]*</p>', '<p>' + meta['byline'] + '</p>', out)
out = out.replace('walkthrough of the PPO paper', 'walkthrough of the ' + meta['aria'] + ' paper')
fn = os.path.join(D, meta['name'] + '-reel.html'); open(fn, 'w').write(out)
m = re.search(r'<script>\n\(\(\) => \{(.*)\}\)\(\);\s*</script>', out, re.S)
open(os.path.join(D, 'chk.cjs'), 'w').write(m.group(1))
print('wrote', fn, len(out))
