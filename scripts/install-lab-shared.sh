#!/usr/bin/env bash
# Install @lab/shared from the public GitHub repo when running outside the
# local sibling-folder setup (e.g. Vercel, Railway).
#
# Logic:
#   1. If ../lab-shared exists, do nothing — local dev setup is intact.
#   2. Otherwise, git-clone lab-shared into ../lab-shared, install + build it.
#   3. The `file:../lab-shared` resolution in package.json then works.
#
# This runs as the Vercel "Install Command":
#   bash scripts/install-lab-shared.sh && pnpm install --frozen-lockfile
set -euo pipefail

LAB_SHARED_REF="${LAB_SHARED_REF:-main}"
SHARED_DIR="$(cd "$(dirname "$0")/../.." && pwd)/lab-shared"

if [ -d "$SHARED_DIR/dist" ]; then
  echo "[install-lab-shared] $SHARED_DIR already present — skipping clone."
  exit 0
fi

if [ -d "$SHARED_DIR" ]; then
  echo "[install-lab-shared] $SHARED_DIR exists but no dist/ — building."
else
  echo "[install-lab-shared] Cloning lab-shared@${LAB_SHARED_REF} → $SHARED_DIR"
  git clone --depth 1 --branch "$LAB_SHARED_REF" \
    https://github.com/MateoGaviraghi/lab-shared.git "$SHARED_DIR"
fi

(cd "$SHARED_DIR" && pnpm install --frozen-lockfile && pnpm build)
echo "[install-lab-shared] done."
