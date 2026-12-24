# Ask a reviewer again

Asking again is host-specific. The two shapes:

```bash
# a reviewer that is a GitHub account
gh api --method POST repos/<owner>/<repo>/pulls/<n>/requested_reviewers \
  -f 'reviewers[]=<login>' 2>/dev/null || true

# a reviewer driven by a comment command — check the reviewer's own docs for the verb
gh pr comment <n> --body "@<reviewer> review"
```

**Before you ask, apply the quota rules** of
[`reviewer-availability.md`](../apply-reviews/reviewer-availability.md):

- A reviewer that refused with **no return time** is not asked again in this run. A second request
  returns the same refusal and uses nothing useful. Record it as unavailable and go on.
- A reviewer that refused with a **return time** is asked **at least one minute after** that time,
  once, and only if no review of the current head arrived by itself. Some bots write that time in
  their first conversation comment and edit it in place: read the latest `updated_at` of that
  comment, not the first one.
- A new notice after your request gives a new time. Wait for it. Do not ask in a loop.
- **A mention can start a coding agent.** A mention of `@copilot` in a comment starts Copilot's
  coding agent, which pushes commits. Request that reviewer through `requested_reviewers` only.

The verb that restarts a comment-driven reviewer, and whether it reviews each push by itself, are
facts of one repository. Read them in `reference.local.md` if it exists. Otherwise take the verb
from the reviewer's documentation, and check the head for a review before you use it.
