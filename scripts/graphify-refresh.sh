#!/bin/sh
# Builds or refreshes the local code graph (graphify-out/, git-ignored) that agents query.
# Code only: no LLM, no API key. Installs the pinned graphify CLI when uv is there and it is missing.
# Run by the hooks in .claude/settings.json; other agents run it by hand.
cd "$(dirname "$0")/.." || exit 1
export PATH="$PATH:$HOME/.local/bin"
if ! command -v graphify >/dev/null 2>&1; then
  command -v uv >/dev/null 2>&1 || { echo 'graphify not installed: install uv, then run this again'; exit 1; }
  uv tool install -q 'graphifyy[sql]==0.9.133' || exit 1
fi
graphify update .
