#!/usr/bin/env bash
# Test the pre-commit hook in a temporary repository.
set -uo pipefail
hook="$(cd "$(dirname "$0")" && pwd)/pre-commit"
fail=0
check() { # <expected: ok|refused> <label> <file> <content> [names]
  local d got
  d=$(mktemp -d)
  git -C "$d" init -q
  printf '%s\n' "${5-acme.?corp}" > "$d/forbidden-names.local.md"
  mkdir -p "$d/$(dirname "$3")"
  printf '%s\n' "$4" > "$d/$3"
  git -C "$d" add -f -- "$3"
  if (cd "$d" && "$hook") > /dev/null 2>&1; then got=ok; else got=refused; fi
  if [ "$got" = "$1" ]; then echo "ok    $2"; else echo "FAIL  $2 (got $got)"; fail=1; fi
  command rm -rf "$d"
}
check ok      'generic text'          a/SKILL.md 'A generic rule: see owner/repo#12'
check refused 'private name'          a/SKILL.md 'The invoice of Acme Corp'
check ok      'name inside a word'    a/SKILL.md 'explain the salting' 'plain|salt'
check refused 'email address'         a/SKILL.md 'write to jane@''company.org'
check ok      'known technical email' a/SKILL.md 'Co-Authored-By: <noreply@anthropic.com> git@github.com:o/r.git'
check refused 'UUID'                  a/SKILL.md 'id 0a1b2c3d-''1111-2222'
check refused 'long number'           a/SKILL.md 'SIREN 12345''6789'
check refused 'local file'            a/reference.local.md 'text'
check refused 'synced file'           synced/a.md 'text'
check refused 'line that starts with plus' a/SKILL.md '++ Acme Corp'
check refused 'empty list of names'   a/SKILL.md 'text' ''
d=$(mktemp -d)
git -C "$d" init -q
echo 'acme' > "$d/forbidden-names.local.md"
echo 'Acme' > "$d/old.md"
git -C "$d" add old.md
git -C "$d" -c user.name=t -c user.email=t@example.com -c core.hooksPath=/dev/null commit -qm init
git -C "$d" rm -q old.md
if (cd "$d" && "$hook") > /dev/null 2>&1; then echo 'ok    commit that only deletes'; else echo 'FAIL  commit that only deletes'; fail=1; fi
command rm -rf "$d"
exit $fail
