#!/usr/bin/env bash
# Build the course site of a platform release into web/dist: the course,
# the v86 assets, the Alpine lab image and the boot snapshots, as
# deploy/build/build.sh does for damn.academy, but with no feedback address
# baked in (the Helm chart sets it in site-config.json at run time).
# Needs Node 24, Go and Playwright's Chromium.
#
#   deploy/release/build-site.sh
set -euo pipefail
cd "$(dirname "$0")/../../web"
npm ci --no-audit --no-fund
node scripts/fetch-v86.mjs
npm run build:lab-image
npm run build:lab-snapshots
env -u VITE_FEEDBACK_URL npm run build
echo "Built web/dist ($(du -sh dist | cut -f1))"
