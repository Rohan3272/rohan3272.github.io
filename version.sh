#!/bin/sh
# Stamp each file's fingerprint into index.html so browsers never show an old copy with a new page.
# Run before every commit that touches styles.css, script.js, cells.js or the resume.
cd "$(dirname "$0")" || exit 1
for f in styles.css script.js cells.js assets/Rohan-Mehta-Resume-2026.pdf; do
  v=$(shasum "$f" | cut -c1-8)
  F="$f" V="$v" perl -pi -e 's{"\Q$ENV{F}\E(\?v=[0-9a-f]+)?"}{"$ENV{F}?v=$ENV{V}"}g' index.html
done
