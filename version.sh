#!/bin/sh
# Stamp each file's fingerprint into index.html so browsers never mix an old stylesheet or script with a new page.
# Run before every commit that touches styles.css, script.js cells.js or the resume.
cd "$(dirname "$0")" || exit 1
for f in styles.css script.js cells.js assets/Rohan-Mehta-Resume-2026.pdf; do
  v=$(shasum "$f" | cut -c1-8)
  perl -pi -e "s/\"\Q$f\E(\?v=[0-9a-f]+)?\"/\"$f?v=$v\"/g" index.html
done
