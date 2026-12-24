---
name: release-upstream
description: Pull main from origin, push it to the upstream remote, and open a dated release PR from main → production on the upstream repo.
---

Sync the working repo's `main` to its `upstream` remote and open a release PR from `main` → `production`.

This skill is repo-agnostic: `origin` is the repo you work in, `upstream` is the repo you release to. Both are read from the local git remotes — nothing is hardcoded.

## Steps

### 0. Resolve the upstream repo

```bash
git remote get-url upstream
```

Extract `owner/repo` from that URL (handles both `git@github.com:owner/repo.git` and `https://github.com/owner/repo.git`). Call it `<upstream-repo>` below.

If there is no `upstream` remote, the repo releases to itself: stop and point the user to the `release` skill, which opens the same PR from `main` → `production` on `origin`.

### 1. Pull and push

Run in parallel:
```bash
git checkout main
git pull origin main
```
Then:
```bash
git push upstream main
```

If `git push upstream main` is rejected (e.g. branch protection), stop and tell the user — do not force-push.

### 2. Compute the commit delta

```bash
git fetch upstream
git log upstream/production..main --oneline --no-merges
```

If there are no commits ahead of `upstream/production`, tell the user and stop — nothing to release.

### 3. Build the PR body

- **Title**: `chore(release): YYYY-MM-DD` where the date is today in local time (use `date +%Y-%m-%d`)

  **Several releases on the same day** — the date alone is then ambiguous, so the title must carry an index. Count the release PRs already titled with today's date, whatever their state:

  ```bash
  gh pr list --repo <upstream-repo> --state all \
    --search "\"chore(release): $(date +%Y-%m-%d)\" in:title" --json number --jq 'length'
  ```

  - count `0` → no index, the title stays `chore(release): YYYY-MM-DD`
  - count `N >= 1` → title becomes `chore(release): YYYY-MM-DD - <N+1>`

  The first release of the day never carries an index; the second is ` - 2`, the third ` - 3`, and so on. If the user passed an explicit index as an argument, use it verbatim and skip the count.

- **Commits section**: list every commit from step 2 as a bullet: `- <subject> (#<PR number if present>)`,
  **except** the version-bump commits whose subject carries a CI-skip keyword (typically
  `chore(release): vX.Y.Z [skip ci]`). Leave them out entirely — they change nothing a reviewer
  needs to test.

- **Changesets** — when the repo has `.changeset/config.json`:
  - Put a `## Notes` section before the commits: the summary of every changeset that `main` adds
    since `upstream/production`, as written, one bullet each (a summary that is already a list
    stays as is). Skip `README.md` and the empty changesets (no package in the frontmatter, or no
    text after it):
    ```bash
    git diff --name-only --diff-filter=A upstream/production..main -- '.changeset/*.md' \
      | grep -v '/README.md$'
    ```
    Then read each file with `git show main:<path>` and keep the text after the second `---`.
  - In the commits section, drop the trailing `(#N)` of a subject: in `origin` that number names
    a pull request of `origin`, and in `<upstream-repo>` GitHub links it to another one.
  - If `main` deleted changesets since `upstream/production` (a `pnpm release:notes` ran), the
    notes are in the new changelog entry that the same commit adds: link that file instead.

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
  --repo <upstream-repo> \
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

If a PR from `main` to `production` already exists on `<upstream-repo>`, print the existing URL instead of creating a new one.

### 5. Report

Print the PR URL. Done.

## Important

- No CI-skip keyword (`[skip ci]` and its variants) in the release PR title or body — see step 3. It makes the release merge skip deployment.
- Always target `<upstream-repo>` as resolved in step 0 — never push or open PRs on other repos in this step.
- Never force-push to upstream.
- If the upstream repo has no `production` branch, stop and ask the user for the release branch instead of picking one.
- If `gh` is not authenticated for the upstream owner's org, stop and tell the user.
