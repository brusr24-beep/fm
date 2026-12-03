#!/usr/bin/env bash
# Copies the Stake web-sdk sample art into apps/popcorn/static/assets.
# It is only a stand-in until our painted art exists, so it is not committed.
set -euo pipefail
SDK_COMMIT=1843d60cedb94b390e641b563f32ad64353bec5e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
git clone --quiet --filter=blob:none --sparse https://github.com/StakeEngine/web-sdk.git "$TMP/sdk"
git -C "$TMP/sdk" sparse-checkout set apps/cluster/static/assets
git -C "$TMP/sdk" checkout --quiet "$SDK_COMMIT"
mkdir -p "$ROOT/apps/popcorn/static/assets"
cp -r "$TMP/sdk/apps/cluster/static/assets/." "$ROOT/apps/popcorn/static/assets/"
echo "Sample assets copied to apps/popcorn/static/assets"
