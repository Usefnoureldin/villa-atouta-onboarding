#!/usr/bin/env bash
# Deploys the Villa Atouta onboarding checklist to its own Vercel project.
#
# Separate from the atouta-website deployment: nothing here touches
# www.villaatouta.com, the atouta-website project, or the atouta-options review link.
#
# villa-atouta-onboarding.html is the source of truth for the page. It is also what
# gets published as the Claude artifact, so it stays at the repo root; this script
# syncs it into the deployable app next to the /api/state function.
set -euo pipefail

export PATH="$HOME/.local/node/bin:$PATH"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="$ROOT/villa-atouta-onboarding.html"
APP="$ROOT/onboarding-app"

[ -f "$SRC" ] || { echo "Missing $SRC" >&2; exit 1; }
[ -d "$APP" ] || { echo "Missing $APP" >&2; exit 1; }

cp "$SRC" "$APP/index.html"

cd "$APP"
vercel deploy --prod --yes

echo
echo "Live: https://villa-atouta-onboarding.vercel.app"
