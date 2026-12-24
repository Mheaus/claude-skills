---
name: release
description: Open a dated release PR from main → production on the repo itself. For repos with no upstream remote — if an upstream remote exists, use release-upstream instead. A repo that releases by tag and GitHub release (no production branch) follows its own release page instead.
---

Open a release PR from `main` → `production` **within the same repo**.

This is the sibling of `release-upstream`. Use this one when the repo releases to itself: there is no separate downstream repo, `production` is just another branch on `origin`.

## Steps

### 0. Check this is the right skill

```bash
git remote -v
```

- If an `upstream` remote **exists**, stop: this repo releases to a separate repo, so `release-upstream` is the correct skill. Tell the user and do nothing else.
- If there is no `origin` remote, stop and list the remotes that do exist — do not guess which one to release on.

Extract `owner/repo` from the `origin` URL (handles both `git@github.com:owner/repo.git` and `https://github.com/owner/repo.git`). Call it `<repo>` below.

### 0b. A repo that releases by tag

Some repos have no `production` branch: a version is a tag and a published GitHub release, and
the release starts the workflows that publish (stores, registries, images). Check before step 1:

```bash
git ls-remote --heads origin production
grep -lE 'release:|types: \[published\]' .github/workflows/*.yml 2>/dev/null
```

If `production` does not exist and a workflow starts on `release: published`, this repo releases by
tag. **Do not open a dated PR.** Read the repo's own release page and follow it: find it from the
`CLAUDE.md` of the repo, or with `grep -rli 'publish a version\|release a version' docs/`. It says
how the version is bumped, what to check, and who approves what. If the repo has no such page, stop
and ask the user how a version is published.

Whatever the page says:

- The version bump is a PR. The user merges it.
- The tag is annotated and names the **merge commit** of that PR, not a local commit.
- Publish the GitHub release of the tag (`gh release create <tag> --verify-tag --generate-notes`):
  a pushed tag alone often starts nothing.
- An environment that waits for an approval is approved by the user, never by you.

### 1. Sync main

```bash
git checkout main
git pull origin main
```

Then make sure nothing local is unpushed:

```bash
git log origin/main..main --oneline
```

If that lists commits, push them with `git push origin main`. If the push is rejected (e.g. branch protection), stop and tell the user — never force-push.

### 2. Compute the commit delta

```bash
git fetch origin
git log origin/production..main --oneline --no-merges
```

If `production` does not exist on the remote, stop and ask the user which branch to release to — do not pick one.

If there are no commits ahead of `origin/production`, tell the user and stop — nothing to release. Check whether the work they expect is still sitting in an unmerged PR, and say so.

### 3. Build the PR body

- **Title**: `chore(release): YYYY-MM-DD` where the date is today in local time (use `date +%Y-%m-%d`)

  **Several releases on the same day** — the date alone is then ambiguous, so the title must carry an index. Count the release PRs already titled with today's date, whatever their state:

  ```bash
  gh pr list --repo <repo> --state all \
    --search "\"chore(release): $(date +%Y-%m-%d)\" in:title" --json number --jq 'length'
  ```

  - count `0` → no index, the title stays `chore(release): YYYY-MM-DD`
  - count `N >= 1` → title becomes `chore(release): YYYY-MM-DD - <N+1>`

  The first release of the day never carries an index; the second is ` - 2`, the third ` - 3`, and so on. If the user passed an explicit index as an argument, use it verbatim and skip the count.

- **Commits section**: list every commit from step 2 as a bullet: `- <subject> (#<PR number if present>)`,
  **except** the version-bump commits whose subject carries a CI-skip keyword (typically
  `chore(release): vX.Y.Z [skip ci]`). Leave them out entirely — they change nothing a reviewer
  needs to test.

  **Never write a CI-skip keyword anywhere in the title or body** — `[skip ci]`, `[ci skip]`,
  `[no ci]`, `[skip actions]`, `[actions skip]`, in any case. GitHub copies the PR body into the
  squash commit on `production`, and a deploy platform that honours these keywords (Dokploy does,
  on the whole push) then skips the release without a trace: no deployment, no log.
- **Test plan**: derive 3–5 checklist items from the commit subjects (focus on `feat` and `fix` entries; skip `chore`/`refactor`/`ci` unless they have user-visible impact)

### 4. Open the PR

Before creating it, check the title and body you are about to send. If either matches, remove the
keyword and check again — never open the PR with it:

```bash
printf '%s\n%s' "$TITLE" "$BODY" \
  | grep -inE '\[(skip ci|ci skip|no ci|skip actions|actions skip)\]' && echo "CI-skip keyword found: fix it"
```

```bash
gh pr create \
  --repo <repo> \
  --base production \
  --head main \
  --title "<title from step 3, with its index if any>" \
  --body "$(cat <<'EOF'
## Commits

<bullet list from step 3>

## Test plan

<checklist from step 3>

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
)"
```

If a PR from `main` to `production` already exists on `<repo>`, print the existing URL instead of creating a new one.

### 5. Report

Print the PR URL. Done.

## Important

- No CI-skip keyword (`[skip ci]` and its variants) in the release PR title or body — see step 3. It makes the release merge skip deployment.
- Always target `<repo>` as resolved in step 0 — never open PRs on another repo in this step.
- Never force-push.
- If the repo has an `upstream` remote, this is the wrong skill — see step 0.
- If `gh` is not authenticated for the repo owner's org, stop and tell the user.
