#!/usr/bin/env bash
# publish.sh — publish the evidence of a test: a pull request artifact, and a comment that links it.
#
#   publish.sh FILE... --title "Feature name" [--note "what it proves"] [--pr N] [--repo owner/repo]
#              [--commit SHA] [--github] [--no-artifact] [--no-comment] [--dry-run]
#
# FILE: a video (.webm .mp4 .mov), an image (.gif .png .jpg .webp), or text (.txt .log .cast .md).
# Give the captures of each state and the recording together: one call makes one artifact.
#
# The artifact "Test <title>" is in the Artifacts tab of the PR. The same title makes a new version
# of the same artifact. It names the commit that you tested: --commit, or the HEAD of the checkout.
# The artifact shows images, transcripts, and a player for each video that is on GitHub.
#
# Fallback: if GitHub refuses the artifact (preview off, no access, throttled), or with
# --no-artifact, the comment alone carries the evidence, and a transcript goes to MinIO.
#
# A video goes to GitHub, because GitHub removes the player of an external video. The upload endpoint
# refuses an App installation token (404), so the script sends the file with the user's own login
# (GH_TOKEN unset, SAKUGA_AGENT_OFF=1). The upload posts nothing: the artifact and the comment keep
# the author that gh uses. If GitHub refuses the file, it goes to MinIO and the artifact links to it.
# An image goes to MinIO, or to GitHub with --github.
#
# With no PR, or with --no-comment, it uploads to MinIO and prints the URLs only: attach them to
# the Linear issue.
#
# Output lines: one `URL <file url>` for each uploaded file, `ARTIFACT <url>` or `ARTIFACT none`, and
# `COMMENT <url>` if it commented.
#
# On GitHub, the file is as visible as the repository, and the API has no call to delete it. On MinIO,
# anyone who has the URL can read it. Do not publish a secret, a token or personal data: a video, a
# screenshot or a log can show them.

set -euo pipefail

ENDPOINT="https://s3.deploy.sakuga.dev"
BUCKET="public"
ACCESS_KEY="test-feature-uploader"
KEYCHAIN_SERVICE="sakuga-minio-test-feature-uploader"
INLINE_MAX_BYTES=$((200 * 1024))
# The marker tells the review watch that the agent wrote this text, not the user.
MARKER='<!-- claude-reply -->'

die() { echo "publish: $*" >&2; exit 1; }
note() { echo "publish: $*" >&2; }

files=() title="" text="" pr="" repo="" commit="" comment=1 dry=0 github=0 artifact=1
while [ $# -gt 0 ]; do
  case "$1" in
    --title) title="$2"; shift 2 ;;
    --note) text="$2"; shift 2 ;;
    --pr) pr="$2"; shift 2 ;;
    --repo) repo="$2"; shift 2 ;;
    --commit) commit="$2"; shift 2 ;;
    --github) github=1; shift ;;
    --no-artifact) artifact=0; shift ;;
    --no-comment) comment=0; shift ;;
    --dry-run) dry=1; shift ;;
    -h | --help) sed -n '2,/^$/p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    -*) die "unknown argument $1" ;;
    *) files+=("$1"); shift ;;
  esac
done
[ ${#files[@]} -gt 0 ] || die "no file"
[ -n "$title" ] || die "--title is required"

type_of() {
  case "$(echo "${1##*.}" | tr '[:upper:]' '[:lower:]')" in
    webm) echo video/webm ;;
    mp4) echo video/mp4 ;;
    mov) echo video/quicktime ;;
    gif) echo image/gif ;;
    png) echo image/png ;;
    jpg | jpeg) echo image/jpeg ;;
    webp) echo image/webp ;;
    txt | log | cast | md) echo "text/plain; charset=utf-8" ;;
    *) return 1 ;;
  esac
}
kind_of() { local t; t=$(type_of "$1"); echo "${t%%/*}"; }
size_of() { wc -c <"$1" | tr -d ' '; }

for i in "${!files[@]}"; do
  f="${files[$i]}"
  [ -f "$f" ] || die "no file: $f"
  type_of "$f" >/dev/null || die "unsupported type: $f"
  f=$(cd "$(dirname "$f")" && pwd -P)/$(basename "$f")
  files[$i]="$f"
done

repo_args=()
[ -n "$repo" ] && repo_args=(--repo "$repo")
if [ $comment -eq 1 ] && [ -z "$pr" ]; then
  pr=$(gh pr view ${repo_args[@]+"${repo_args[@]}"} --json number -q .number 2>/dev/null || true)
fi
[ $comment -eq 1 ] && [ -n "$pr" ] || { comment=0 artifact=0 github=0; }
if [ $comment -eq 1 ] && [ -z "$repo" ]; then
  repo=$(gh repo view --json nameWithOwner -q .nameWithOwner 2>/dev/null) || { note "no repository found, no artifact"; artifact=0; }
fi

# `urls[i]` is where files[i] went. It stays empty for a transcript that the artifact shows.
urls=()
for i in "${!files[@]}"; do urls[$i]=""; done

label_of() { local b; b=$(basename "$1"); echo "${b%.*}"; }

inline() { # a transcript small enough, not a .cast: that format is for a player
  [ "$(kind_of "$1")" = text ] && [ "${1##*.}" != cast ] && [ "$(size_of "$1")" -le $INLINE_MAX_BYTES ]
}

repo_id=""
upload_github() { # $1 index. Returns 1 if GitHub refused the file.
  local f="${files[$1]}" out login=(env -u GH_TOKEN SAKUGA_AGENT_OFF=1)
  if [ $dry -eq 1 ]; then
    urls[$1]="https://github.com/user-attachments/assets/<id>"
    echo "DRY upload $f to GitHub with the user's login"
    return
  fi
  [ -n "$repo_id" ] || repo_id=$("${login[@]}" gh api "repos/$repo" --jq .id 2>/dev/null) || repo_id=""
  if [ -n "$repo_id" ] && out=$("${login[@]}" gh api -X POST -H 'Content-Type: application/octet-stream' --input "$f" \
    "https://uploads.github.com/user-attachments/assets?name=$(jq -rn --arg n "$(basename "$f")" '$n | @uri')&content_type=$(jq -rn --arg t "$(type_of "$f")" '$t | @uri')&repository_id=$repo_id" \
    --jq .url 2>/dev/null) && [[ "$out" == https://github.com/user-attachments/* ]]; then
    urls[$1]="$out"
    return
  fi
  note "GitHub refused $(basename "$f"), MinIO instead"
  return 1
}

to_github() { # $1 file
  [ $comment -eq 1 ] && [ -n "$repo" ] || return 1
  case "$(kind_of "$1")" in video) ;; image) [ $github -eq 1 ] ;; *) return 1 ;; esac
}

upload() { # $1 index
  if to_github "${files[$1]}" && upload_github "$1"; then return; fi
  local f="${files[$1]}" slug key url secret code
  slug=$(echo "$title" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9]\{1,\}/-/g; s/^-//; s/-$//' | cut -c1-40)
  key="${pr:+pr$pr-}$(date +%Y%m%d-%H%M%S)-$slug$([ ${#files[@]} -gt 1 ] && echo "-$(($1 + 1))" || true).${f##*.}"
  url="$ENDPOINT/$BUCKET/$key"
  urls[$1]="$url"
  if [ $dry -eq 1 ]; then echo "DRY upload $f as $(type_of "$f") to $url"; return; fi
  secret=$(security find-generic-password -a "$ACCESS_KEY" -s "$KEYCHAIN_SERVICE" -w 2>/dev/null) ||
    die "no Keychain item '$KEYCHAIN_SERVICE'. Add it, or attach the file to Linear by hand."
  AWS_ACCESS_KEY_ID="$ACCESS_KEY" AWS_SECRET_ACCESS_KEY="$secret" AWS_DEFAULT_REGION=us-east-1 \
    aws s3 cp "$f" "s3://$BUCKET/$key" --content-type "$(type_of "$f")" --endpoint-url "$ENDPOINT" >/dev/null
  code=$(curl -s -o /dev/null -w '%{http_code}' -I "$url")
  [ "$code" = 200 ] || die "uploaded, but $url answers $code"
}

# The evidence as Markdown. A video must be alone in its paragraph to show a player.
embeds() { # $1 comment|artifact
  local i f u l
  for i in "${!files[@]}"; do
    f="${files[$i]}" u="${urls[$i]}" l=$(label_of "${files[$i]}")
    echo
    case "$(kind_of "$f")" in
      video) case "$u" in
        "$ENDPOINT"/*) if [ "$1" = artifact ]; then echo "[▶ Recording: $l]($u)"; else
          printf '<video src="%s" controls muted></video>\n\n([video](%s) if the player does not show)\n' "$u" "$u"; fi ;;
        *) echo "$u" ;;
      esac ;;
      image) echo "![$l]($u)" ;;
      text) if [ -n "$u" ]; then echo "[$l — transcript]($u)"; elif [ "$1" = artifact ]; then
        if [ "${f##*.}" = md ]; then cat "$f"; echo; else
          printf '<details><summary>%s</summary>\n\n~~~~~~text\n' "$l"
          # A line of tildes in the transcript would close the block: the zero-width space stops that.
          LC_ALL=C sed $'s/\x1b\\[[0-9;?]*[A-Za-z]//g; s/\r$//; s/^~~~~~~/\xe2\x80\x8b~~~~~~/' "$f"
          printf '\n~~~~~~\n\n</details>\n'
        fi; fi ;;
    esac
  done
}

comment_body() { # $1 artifact url, or empty
  printf '### Test recording — %s\n' "$title"
  [ -z "$text" ] || printf '\n%s\n' "$text"
  [ -z "$1" ] || printf '\n[Evidence in the Artifacts tab](%s)\n' "$1"
  embeds comment
  printf '\n%s\n' "$MARKER"
}

# The API accepts any commit id, a wrong one included. Only a commit of the PR is a valid link.
tested="" pinned="" state=""
find_commit() {
  tested="$commit"
  if [ -z "$tested" ]; then
    git remote -v 2>/dev/null | grep -qiE "[:/]$repo(\.git)?[[:space:]]" || return 0
    tested=$(git rev-parse HEAD 2>/dev/null) || return 0
    [ -z "$(git status --porcelain --untracked-files=no 2>/dev/null)" ] || state=", with uncommitted changes"
  fi
  pinned=$(gh api --paginate "repos/$repo/pulls/$pr/commits?per_page=100" --jq '.[].sha' 2>/dev/null |
    grep "^$tested" | head -1) || pinned=""
  if [ -z "$pinned" ]; then
    state="$state, not in this pull request"
    note "commit ${tested:0:8} is not in PR $pr: push first, or the artifact has no commit"
  fi
}

artifact_body() {
  [ -z "$text" ] || printf '%s\n\n' "$text"
  [ -z "$tested" ] || printf 'Tested on `%s`%s.\n' "${tested:0:8}" "$state"
  embeds artifact
  printf '\n%s\n' "$MARKER"
}

artifact_link="" artifact_status=""
put_artifact() {
  local name out err number
  name=$(printf 'Test %s' "$title" | perl -CSD -pe 's/[^\p{L}\p{N}\p{M} ._-]+/ /g; s/\s+/ /g; $_ = substr($_, 0, 200); s/[ ._-]+$//')
  find_commit
  if [ $dry -eq 1 ]; then
    echo "DRY artifact \"$name\" on $repo#$pr, commit ${pinned:-none}, with this body:"
    artifact_body
    artifact_link="https://github.com/$repo/pull/$pr/artifacts/<number>"
    return 0
  fi
  err=$(mktemp)
  if out=$(artifact_body | jq -Rs --arg c "$pinned" '{type: "generic", body: .} + (if $c == "" then {} else {commit_oid: $c} end)' |
    gh api -i -X PUT "repos/$repo/pulls/$pr/artifacts/$(jq -rn --arg n "$name" '$n | @uri')" --input - 2>"$err") &&
    number=$(echo "$out" | tr -d '\r' | sed '1,/^$/d' | jq -er .number); then
    artifact_link="https://github.com/$repo/pull/$pr/artifacts/$number"
    echo "$out" | head -1 | grep -q ' 201' && artifact_status=created || artifact_status=updated
    rm -f "$err"
    return 0
  fi
  note "no artifact, the comment carries the evidence: $(head -1 "$err")"
  rm -f "$err"
  return 1
}

# On a new version, edit the comment that already links the artifact.
post_comment() {
  local id="" body link=""
  body=$(mktemp)
  comment_body "$artifact_link" >"$body"
  if [ "$artifact_status" = updated ]; then
    id=$(gh api --paginate "repos/$repo/issues/$pr/comments?per_page=100" 2>/dev/null |
      jq -rs --arg l "($artifact_link)" --arg m "$MARKER" \
        '[add[]? | select((.body | contains($l)) and (.body | contains($m)))] | last | .id // empty') || id=""
  fi
  if [ -n "$id" ] && link=$(gh api -X PATCH "repos/$repo/issues/comments/$id" -F "body=@$body" --jq .html_url 2>/dev/null); then
    echo "$link"
  else
    gh pr comment "$pr" ${repo_args[@]+"${repo_args[@]}"} --body-file "$body"
  fi
  rm -f "$body"
}

for i in "${!files[@]}"; do
  if [ $artifact -eq 0 ] || ! inline "${files[$i]}"; then upload "$i"; fi
done
if [ $artifact -eq 1 ] && ! put_artifact; then
  for i in "${!files[@]}"; do [ -n "${urls[$i]}" ] || upload "$i"; done
fi

if [ $dry -eq 1 ]; then
  [ $comment -eq 0 ] || { echo "DRY comment on PR $pr:"; comment_body "$artifact_link"; }
  exit 0
fi
for u in "${urls[@]}"; do [ -z "$u" ] || echo "URL $u"; done
[ $comment -eq 1 ] || exit 0
echo "ARTIFACT ${artifact_link:-none}"
comment_link=$(post_comment)
echo "COMMENT $comment_link"
