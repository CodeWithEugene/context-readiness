#!/usr/bin/env bash
# Deploy the same code to the judge copy of the app.
# The Marketplace listed app cannot be installed from a console link while its listing is in review,
# so judges install an unlisted copy with its own app id. See docs/decisions/0004-judge-copy.md.
# Usage: JUDGE_APP_ID=<uuid> scripts/deploy-judge-copy.sh [environment]
set -euo pipefail
cd "$(dirname "$0")/.."
: "${JUDGE_APP_ID:?set JUDGE_APP_ID to the app id of the judge copy}"
env="${1:-production}"
cp manifest.yml manifest.marketplace.bak
trap 'mv manifest.marketplace.bak manifest.yml' EXIT
sed -i.tmp -E "s|(id: ari:cloud:ecosystem::app/).*|\1${JUDGE_APP_ID}|" manifest.yml && rm -f manifest.yml.tmp
forge deploy -e "$env" --non-interactive --approve MAJOR_VERSION_RULE
