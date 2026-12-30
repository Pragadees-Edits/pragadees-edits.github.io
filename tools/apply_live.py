"""Merge the files copied from the live Netlify site (live/) into the site,
drop the wedding film, fix the counts and words, and point og:image at GitHub Pages."""
import json, os, re, shutil, sys
root = sys.argv[1] if len(sys.argv) > 1 else "."
live = os.path.join(root, "live")
if os.path.isdir(live):
    for d, _, fs in os.walk(live):
        for f in fs:
            src = os.path.join(d, f); rel = os.path.relpath(src, live)
            dst = os.path.join(root, rel); os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copyfile(src, dst)
    shutil.rmtree(live)
DROP = "meera-karthik-teaser"
p = os.path.join(root, "js/data.js"); s = open(p, encoding="utf-8").read()
m = re.search(r"window\.PM_WORKS\s*=\s*(\[.*?\]);\s*window\.PM_CATS", s, re.S)
works = json.loads(m.group(1))
works = [w for w in works if w["id"] != DROP]
for i, w in enumerate(works, 1): w["n"] = f"{i:02d}"
s = s[:m.start(1)] + json.dumps(works, ensure_ascii=False, indent=1) + s[m.end(1):]
open(p, "w", encoding="utf-8").write(s)
films = len(works); cuts = sum(len(w["cuts"]) for w in works)
for f in os.listdir(os.path.join(root, "media")):
    if f.startswith("meera-karthik"): os.remove(os.path.join(root, "media", f))
for f in os.listdir(os.path.join(root, "posters")):
    if f.startswith("meera-karthik"): os.remove(os.path.join(root, "posters", f))
h = os.path.join(root, "index.html"); t = open(h, encoding="utf-8").read()
t = re.sub(r"\b\d+ films", f"{films} films", t)
t = re.sub(r'data-count="\d+">\d+</b><span>films', f'data-count="{films}">{films}</b><span>films', t)
t = re.sub(r'data-count="\d+">\d+</b><span>cuts', f'data-count="{cuts}">{cuts}</b><span>cuts', t)
t = t.replace(", wedding,", ",").replace(", weddings and real estate", " and real estate").replace(" weddings,", "")
t = re.sub(r'(og:image" content=")https://[^/"]+/', r'\1https://pragadees-edits.github.io/', t)
open(h, "w", encoding="utf-8").write(t)
left = [l for l in t.splitlines() if re.search(r"wedding|meera|karthik", l, re.I)]
print("films", films, "cuts", cuts, "wedding lines left:", left)
