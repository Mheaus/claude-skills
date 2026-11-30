---
name: security-morning
description: Morning security routine for self-hosted servers — read the overnight reports of the vulnerability scanners and version watches, tell new findings from scanner noise, check what is really exposed and what upstream has already fixed, update the security board (one ticket per root cause, comments on the open ones), and apply the fixes that are possible today within the release cooldown. Use when the user asks for the security morning routine, to read the Trivy reports, or to update the security board.
argument-hint: [optional: a host, a report date, or "board only"]
---

The goal is a board that says the truth every morning: what is new, what can be fixed today, what
waits on upstream and until when. A report read without a board update is lost. A board updated
from a report that nobody checked is wrong.

**Read `reference.local.md` beside this file first.** It holds the facts of one setup: the hosts
and how to reach them, where the reports are posted, the tracker team, the scanner image, the
commands that query the deployment platform, and the open tickets. If it is absent, ask the user
for those facts and offer to write the file.

## 1. Collect every report since the last run

- Read the report channel from the last run of this routine (or 48 h back). Read **every** report,
  not only the newest: a report that no one triaged is still open. If a morning was missed, catch
  up every night since the last run, and say in the report which nights were caught up.
- Check that the work planned since the last run really happened. A scheduled job of the session
  is lost when the session is busy or closed at its time: compare the running version with the
  plan before you report anything as done.
- List the reports by host and by date, and note which ones have no ticket. Compare against the
  open tickets of the security team.
- Also read the other watches (runtime version watch, deployment alerts, failed backups). A
  security watch that posts nothing for a day can be a watch that does not run: check its log or
  its last state file date.

## 2. Tell new findings from noise

A count of "N new vulnerabilities" is a claim of the scanner, not a fact. Before you act on a
burst, find its cause:

- **A retagged image.** If a container runs an image that its tag no longer points to, the report
  shows it by image ID, finds no previous state, and lists every vulnerability as new. Compare the
  image ID of the running container with the image of its tag. This also reveals a deployment
  that did not complete (see §6).
- **A binary the scanner reads inside a package.** Go standard library CVEs in a Node or Postgres
  image usually come from a bundled Go binary (a bundler, an init helper). They are real but old.
  Say where they come from before you prioritise them.
- **The runtime's own package manager.** A CVE in the bundled npm or pip of a base image has no
  exposure if the app never runs it at run time. Removing it is a cleanup, not a fix.
- **Build tools shipped in a production image.** Native binaries of bundlers and compilers in
  `node_modules` (esbuild, a native TypeScript compiler) carry old Go standard libraries. They never
  run in production. The fix is to drop dev dependencies from the final stage.
- **A new advisory on an unchanged image.** When the image ID did not change, the scanner learned
  of a new advisory. The finding is real but not a regression: check the advisory, not the deploy.
- **A false positive by version range.** An advisory for a feature that exists only in a newer
  major line (a filter, a module) can match an older line by package version. Read the advisory
  before you rank it, and write "probable false positive" with the reason.

Group what is left **by root cause**, not by image: one library or one distribution advisory
across twenty containers is one ticket.

## 3. Find out whether a fix exists, and since when

For each root cause:

1. Read the advisory (distribution tracker, GitHub advisory, project changelog). Note the fixed
   version and its **publication date and time**.
2. Find the newest upstream image or release, and its publication date. If it was published
   before the advisory, it cannot contain the fix: rebuilding now changes nothing.
3. If a newer image exists, scan it before you claim it is fixed (`--image-src remote`, so nothing
   is pulled into the running engine). Write "scanned" or "inferred from the date" in the ticket
   for each image: the two are not the same evidence.
4. Apply the release cooldown of `reference.local.md`. A fix younger than the cooldown waits, and
   the ticket says the first date it becomes possible. For an image republished under the same tag,
   the cooldown starts at the last push of the tag, not at the upstream package release.

A pinned minor tag (`runtime:22.22-…`) stops at its last patch. If an image is several security
releases behind, check its pin before you wait for upstream: the fix is often a one-line change.

## 4. Check the exposure

Before you rank a finding, prove what can reach the vulnerable code:

- Resolve each tool's domain in a **public** DNS server and send a request to the public IP.
  Note the status code. Do not test from inside the private network: a host that answers there
  can be closed outside.
- List the ports that each container publishes, and on which address (public, private network,
  none).
- Read the advisory for the vulnerable component: a flaw in a file-writing API of a library is not
  a flaw in its network server.

Write the exposure table in the ticket. A rank without it is a guess.

## 5. Update the board

- **A new root cause:** one ticket with the advisory link, the fixed version, the images, the
  exposure, what was verified and how, the first possible date, and a checklist that ends on a
  verification by a new scan.
- **An open ticket:** a dated comment with what changed (new image, new finding of the same family,
  no upstream release yet). Move its due date if upstream is late, and say so in the comment.
- **A defect of the watch itself** (false burst, missed host): its own ticket. The routine is only
  as good as its reports.
- Close a ticket only after a scan shows the finding gone.

Never paste secrets, private keys or tokens into a ticket, even partly.

## 6. Apply what is possible today

Do what is safe and in scope, and ask before anything else:

- **A rebuild or redeploy that picks up a fixed base image:** probe the public status codes first,
  redeploy, wait for the deployment state, probe again, then scan the new image. Confirm with the
  user before you touch production, unless they asked for it in this session.
- **A pinned version in a repository:** open a pull request with the bump, the evidence (scan of
  the new base image) and what to check after the merge. Never merge it yourself.
- **Out of scope for the routine:** host reboots, database restarts, mail server upgrades, broad
  image prunes. Plan them in the ticket with a time window and let the user decide.
- **An approved upgrade of a service:** follow the `security-upgrade` skill (backup, test on a copy,
  probes before and after, rollback).

While you look at the services, report any anomaly you see, even outside security: a service that
rolled back its last update, a task that fails in a loop, a backup that did not run, a build
failure in the report channel. For a failed build, check whether a later deployment of the same
app succeeded: a release where some apps shipped and others did not is a partial release. Say it first
in the report: a release that silently did not ship costs more than most HIGH findings.

## 7. Report

Short, in the user's language, in this order:

1. Anomalies outside security that need someone now.
2. What was fixed today, with the evidence (scan result, status codes before and after).
3. What waits, per ticket, with its first possible date.
4. The tickets created or updated, with links.
5. What you inferred without checking, named as such.

## Important

- Never merge, never force-push, never prune images broadly.
- Respect the access rules of `reference.local.md` (sudo, files never to read).
- The board is the memory of this routine: do not keep findings only in the conversation.
