#!/usr/bin/env bash
# Stop hook: if source changed on this branch but docs/STATE.md did not, remind once.
# Silent when nothing relevant changed. Never loops (stop_hook_active) and never fails the session.
input="$(cat)"
echo "$input" | grep -q '"stop_hook_active"[[:space:]]*:[[:space:]]*true' && exit 0
cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
base="$(git merge-base HEAD origin/main 2>/dev/null)" || exit 0
changed="$( { git diff --name-only "$base" 2>/dev/null; git ls-files --others --exclude-standard; } | sort -u)"
echo "$changed" | grep -Eq '^(src|supabase|scripts|public)/' || exit 0
echo "$changed" | grep -qx 'docs/STATE.md' && exit 0
printf '%s' '{"decision":"block","reason":"Source files changed on this branch but docs/STATE.md was not updated. Do the end-of-session routine in docs/README.md (rewrite STATE.md, update roadmap.md, log decisions), commit it, then finish. If nothing needs recording, say so and stop."}'
exit 0
