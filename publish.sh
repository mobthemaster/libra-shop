#!/usr/bin/env bash
# Bump the cache-busting ?v= on CSS/JS so phones load the new version, then commit and push.
# Usage: ./publish.sh "what changed"
set -euo pipefail
cd "$(dirname "$0")"
v=$(date +%Y%m%d%H%M%S)
sed -i -E "s/(style\.css|items\.js|app\.js|motion\.js|music\.js)\?v=[A-Za-z0-9]+/\1?v=$v/g" index.html
git add -A
git commit -qm "${1:-Update shop}"
git push -q origin main
echo "pushed with v=$v"
