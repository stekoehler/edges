#!/usr/bin/env bash
# G1 gate: rewrite git author/committer identity + strip sensitive blobs before first public push.
#
# RUN ONLY ON PERSONAL HARDWARE with personal accounts.
# Do not run on corporate infrastructure — rewritten history must never exist there.
#
# Prerequisites:
#   pip install git-filter-repo   # or: brew install git-filter-repo
#
# Usage:
#   export G1_OLD_EMAIL="you@corporate.example"   # email to replace everywhere in history
#   export G1_NAME="Your Name"
#   export G1_EMAIL="you@personal.example"
#   ./scripts/g1_rewrite_identity.sh
#
# Optional:
#   export G1_STRIP_CURSOR_COAUTHOR=1             # default on — strip Cursor co-author trailer
#   export G1_STRIP_PATHS="path/one path/two"     # extra paths to purge from all history

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

OLD_EMAIL="${G1_OLD_EMAIL:?Set G1_OLD_EMAIL to the email being replaced}"
NAME="${G1_NAME:?Set G1_NAME}"
EMAIL="${G1_EMAIL:?Set G1_EMAIL}"
STRIP_CURSOR_COAUTHOR="${G1_STRIP_CURSOR_COAUTHOR:-1}"

# Tracked by mistake in 537bf4a — commercial recording + athlete-identifying filename.
# Purge from every commit in the same filter-repo pass as the email rewrite.
DEFAULT_STRIP_PATHS=(
  "samples/Lover Girl (Nora's Version).mp3"
)

echo "[START]: G1 identity rewrite"
echo "  Old email: $OLD_EMAIL"
echo "  New name:  $NAME"
echo "  New email: $EMAIL"
echo "  Strip Co-authored-by: Cursor: $STRIP_CURSOR_COAUTHOR"
echo "  Strip paths:"
printf '    - %s\n' "${DEFAULT_STRIP_PATHS[@]}"
if [[ -n "${G1_STRIP_PATHS:-}" ]]; then
  # shellcheck disable=SC2206
  EXTRA=($G1_STRIP_PATHS)
  printf '    - %s\n' "${EXTRA[@]}"
fi
echo ""
echo "WARNING: This rewrites ALL history. Ensure no corporate remote is configured."
git remote -v || true
read -r -p "Continue? [y/N] " ans
[[ "$ans" == "y" || "$ans" == "Y" ]] || exit 1

if ! command -v git-filter-repo >/dev/null 2>&1; then
  echo "[ERROR]: git-filter-repo not found. Install: pip install git-filter-repo"
  exit 1
fi

COMMIT_CALLBACK=""
if [[ "$STRIP_CURSOR_COAUTHOR" == "1" ]]; then
  COMMIT_CALLBACK='import re
msg = commit.message.decode("utf-8", errors="replace")
msg = re.sub(r"^Co-authored-by: Cursor <cursoragent@cursor.com>\n?", "", msg, flags=re.MULTILINE)
commit.message = msg.encode("utf-8")'
fi

FILTER_ARGS=(--force --invert-paths)
for p in "${DEFAULT_STRIP_PATHS[@]}"; do
  FILTER_ARGS+=(--path "$p")
done
if [[ -n "${G1_STRIP_PATHS:-}" ]]; then
  # shellcheck disable=SC2206
  for p in $G1_STRIP_PATHS; do
    FILTER_ARGS+=(--path "$p")
  done
fi

git filter-repo "${FILTER_ARGS[@]}" \
  --email-callback "return email.replace(b'${OLD_EMAIL}', b'${EMAIL}')" \
  --name-callback "return b'${NAME}'" \
  ${COMMIT_CALLBACK:+--commit-callback "$COMMIT_CALLBACK"}

# Repo-local identity (survives without global git config)
git config user.name "$NAME"
git config user.email "$EMAIL"

echo ""
echo "[VERIFY]: unique author emails in history"
if git log --format='%ae' | sort -u | grep -qF "$OLD_EMAIL"; then
  echo "[ERROR]: still found $OLD_EMAIL in history"
  exit 1
fi

echo "[VERIFY]: grep tracked files for old email"
if git grep -iF "$OLD_EMAIL" 2>/dev/null; then
  echo "[ERROR]: old email still in tracked files — fix before push"
  exit 1
fi

echo "[VERIFY]: stripped paths absent from history"
for p in "${DEFAULT_STRIP_PATHS[@]}"; do
  if git log --all --full-history -- "$p" | grep -q .; then
    echo "[ERROR]: $p still in history"
    exit 1
  fi
done

echo "[SUCCESS]: G1 rewrite complete. Next:"
echo "  1. git log --format='%an <%ae> | %cn <%ce>' | head"
echo "  2. Create private GitHub repo; git push"
echo "  3. Do NOT push to any corporate remote"
