#!/usr/bin/env bash
# Two-machine workflow helper — see docs/TWO_MACHINE_WORKFLOW.md.
#
# Commands:
#   status                        Ahead/behind vs hub/main
#   start-wip <topic>             New wip/cursor-<topic> from hub/main (MacBook)
#   pull-main                     Fetch + rebase current WIP branch on hub/main (MacBook)
#   push-wip                      ci_gate + push current WIP branch to hub (MacBook)
#   merge-gate <branch> "<msg>"   Squash-merge <branch> into main, ci_gate, push hub + github (personal Mac)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

HUB_REMOTE="hub"
# The GitHub remote's local name isn't fixed (it's "origin" on this Mac) — resolve by URL.
GITHUB_REMOTE="$(git remote -v | awk '/github\.com/ && /\(push\)/ {print $1; exit}')"

require_clean_tree() {
  if [[ -n "$(git status --porcelain)" ]]; then
    echo "[ERROR]: working tree not clean — commit or stash before running $1" >&2
    exit 1
  fi
}

run_ci_gate() {
  echo "[PROGRESS]: running ci_gate..."
  uv run python scripts/ci_gate.py
}

cmd_status() {
  git fetch "$HUB_REMOTE"
  local branch
  branch="$(git rev-parse --abbrev-ref HEAD)"
  echo "[branch] $branch"
  git rev-list --left-right --count "${HUB_REMOTE}/main...${branch}" \
    | awk '{print "  behind hub/main: " $1 "\n  ahead of hub/main: " $2}'
}

cmd_start_wip() {
  local topic="${1:?usage: start-wip <topic>}"
  require_clean_tree "start-wip"
  git fetch "$HUB_REMOTE"
  git checkout -b "wip/cursor-${topic}" "${HUB_REMOTE}/main"
  echo "[SUCCESS]: on wip/cursor-${topic}, based on ${HUB_REMOTE}/main"
}

cmd_pull_main() {
  require_clean_tree "pull-main"
  local branch
  branch="$(git rev-parse --abbrev-ref HEAD)"
  git fetch "$HUB_REMOTE"
  git rebase "${HUB_REMOTE}/main"
  echo "[SUCCESS]: ${branch} rebased on ${HUB_REMOTE}/main"
}

cmd_push_wip() {
  local branch
  branch="$(git rev-parse --abbrev-ref HEAD)"
  case "$branch" in
    wip/*) ;;
    *)
      echo "[ERROR]: refusing to push-wip from '${branch}' — not a wip/* branch" >&2
      exit 1
      ;;
  esac
  run_ci_gate
  git push "$HUB_REMOTE" "$branch"
  echo "[SUCCESS]: pushed ${branch} to ${HUB_REMOTE}"
  echo "[NEXT]: append a (handoff -> personal) entry to progress.md if this is ready to merge."
}

cmd_merge_gate() {
  local branch="${1:?usage: merge-gate <branch> \"<msg>\"}"
  local msg="${2:?usage: merge-gate <branch> \"<msg>\"}"

  if [[ -z "$GITHUB_REMOTE" ]]; then
    echo "[ERROR]: no remote pointing at github.com found — add one before merge-gate" >&2
    exit 1
  fi

  # Cursor/WIP tips sometimes carry Co-authored-by trailers meant for the WIP history,
  # not the squash commit landing on main — strip them from the caller-supplied message too.
  msg="$(printf '%s\n' "$msg" | grep -vi '^co-authored-by:' || true)"
  if [[ -z "$msg" ]]; then
    echo "[ERROR]: commit message empty after stripping Co-authored-by trailers" >&2
    exit 1
  fi

  local current
  current="$(git rev-parse --abbrev-ref HEAD)"
  if [[ "$current" != "main" ]]; then
    echo "[ERROR]: merge-gate must run from main (currently on ${current})" >&2
    exit 1
  fi
  require_clean_tree "merge-gate"

  git fetch "$HUB_REMOTE"

  local ref="$branch"
  if git rev-parse --verify --quiet "${HUB_REMOTE}/${branch}" >/dev/null; then
    ref="${HUB_REMOTE}/${branch}"
  elif ! git rev-parse --verify --quiet "$branch" >/dev/null; then
    echo "[ERROR]: branch '${branch}' not found locally or as ${HUB_REMOTE}/${branch}" >&2
    exit 1
  fi

  echo "[PROGRESS]: squash-merging ${ref} into main..."
  if ! git merge --squash "$ref"; then
    echo "[ERROR]: squash merge has conflicts — resolve, then commit manually (do not use this script for the commit)." >&2
    exit 1
  fi

  if [[ -z "$(git status --porcelain)" ]]; then
    echo "[ERROR]: nothing staged after squash merge — ${ref} has no changes vs main?" >&2
    git merge --abort 2>/dev/null || true
    exit 1
  fi

  # Gate on the merged tree BEFORE committing, so a failure never lands a broken commit on main.
  if ! run_ci_gate; then
    echo "[ERROR]: ci_gate failed on squash-merged tree — resetting main, nothing pushed." >&2
    git reset --hard main
    exit 1
  fi

  git commit -m "$msg"
  git push "$HUB_REMOTE" main
  git push "$GITHUB_REMOTE" main
  echo "[SUCCESS]: merged ${ref} -> main, pushed ${HUB_REMOTE} + ${GITHUB_REMOTE} (Netlify will deploy)."
}

main() {
  local sub="${1:-}"
  shift || true
  case "$sub" in
    status) cmd_status "$@" ;;
    start-wip) cmd_start_wip "$@" ;;
    pull-main) cmd_pull_main "$@" ;;
    push-wip) cmd_push_wip "$@" ;;
    merge-gate) cmd_merge_gate "$@" ;;
    *)
      echo "usage: $0 {status|start-wip <topic>|pull-main|push-wip|merge-gate <branch> \"<msg>\"}" >&2
      exit 1
      ;;
  esac
}

main "$@"
