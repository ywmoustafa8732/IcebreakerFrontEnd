#!/usr/bin/env bash
set -euo pipefail

# Clone the iAPS project (Artificial-Pancreas/iAPS) into this repo under external/iAPS
# Source: https://github.com/Artificial-Pancreas/iAPS
#
# Usage:
#   bash scripts/clone_iaps.sh
#
# Notes:
# - Uses --recurse-submodules to fetch iAPS submodules
# - Re-runnable: will pull latest changes if the folder already exists

TARGET_DIR="external/iAPS"
REPO_URL="https://github.com/Artificial-Pancreas/iAPS.git"

mkdir -p "$(dirname "$TARGET_DIR")"

if [ -d "$TARGET_DIR/.git" ]; then
  echo "[iAPS] Repo exists. Pulling latest changes..."
  git -C "$TARGET_DIR" pull --ff-only
  git -C "$TARGET_DIR" submodule update --init --recursive
else
  echo "[iAPS] Cloning repository..."
  git clone --recurse-submodules --branch=main "$REPO_URL" "$TARGET_DIR"
fi

echo "[iAPS] Done. Location: $TARGET_DIR"


