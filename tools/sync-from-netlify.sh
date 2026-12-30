#!/usr/bin/env bash
# One-time copy of the files that changed on the live Netlify site on Dec 26, 2026
# (the two new reels and the updated page files). Runs on GitHub's servers.
set -euo pipefail
B=https://pragadees-edits.netlify.app
for f in index.html js/data.js js/app.js js/hero.js css/site.css og.jpg favicon.svg \
         media/boutique-reel.mp4 media/boutique-reel-preview.mp4 \
         media/palm-residences.mp4 media/palm-residences-preview.mp4 \
         posters/boutique-reel.webp posters/palm-residences.webp; do
  mkdir -p live/$(dirname "$f")
  curl -fsSL --retry 3 -o "live/$f" "$B/$f"
  echo "got $f $(stat -c %s "live/$f")"
done
