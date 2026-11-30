---
name: security-upgrade
description: Upgrade one self-hosted service to a fixed release without losing data or an hour of uptime — check the release age and notes, scan the new image, back up, test the new version on a copy of the data, deploy through the platform, compare public probes before and after, roll back on any difference, then rescan and update the ticket. Use when a security ticket says a fixed version is available and the user approved the upgrade, or when asked to bump a service image (a database, an object store, a notification server, a mail stack, a monitoring tool).
---

An upgrade is done when the service answers exactly as it did before, on the new version, and a
scan proves the finding is gone. Every step below produces one piece of that proof. Skip a step and
the claim "upgraded, nothing changed" becomes a guess.

**Read `reference.local.md` beside this file first.** It holds the facts of one setup: hosts and
SSH users, the deployment platform API and how to authenticate, the scanner command, where backups
go, and the probe list of each service. If it is absent, ask the user for those facts and offer to
write the file.

## 0. Approval and scope

- Do nothing in production without an approval given in this session for this service. An
  approval for one service, one version or one evening does not carry over to another.
- One service at a time. If two instances run the same software, finish and verify the first one
  before you touch the second one.
- An approval for "tonight" is not a scheduled task: a session-only job that fires while the
  session is busy or closed is lost without a trace. After a scheduled upgrade time, check the
  running version yourself before you report it done.

## 1. Is the release allowed?

1. Read the publication date and time of the target release, and its author. Apply the release
   cooldown of `reference.local.md`. A release younger than the cooldown waits; write the first
   possible date and time (UTC) in the ticket.
2. List every release newer than the one in production. If a newer one exists and is past the
   cooldown, take it instead. If it is not past the cooldown, say so and keep the older target.
3. For a container image that is republished under the same tag (`postgres:18`, `nginx:alpine`),
   the cooldown counts from the date the tag was last pushed, not from the upstream release. If the
   tag is too recent, pin the digest of an older push that is past the cooldown.
4. Read the release notes of **every** version between production and target, not only the last
   one. Write down: config or environment changes, data format or schema migrations, removed
   options, steps the notes say to do by hand, and notes about clusters that do not apply to a
   single node.

## 2. Scan the target before you install it

Scan the target image remotely (nothing is pulled into the running engine). Compare it with a
scan of the version in production. Write both counts in the ticket. If the target does not remove
the finding of the ticket, say so before you go on: the upgrade may still be worth it, but the
ticket stays open.

## 3. Record "before"

Before you change anything, record what the outside world sees, from outside the host:

- resolve the domain with a public DNS server and send requests to the public IP;
- for each endpoint of `reference.local.md`: the status code, and for one stored object its ETag
  or checksum;
- the negative checks: an anonymous write, a listing, a private path must stay refused;
- for an authenticated client that matters (a device token, an app key): one authenticated call;
- for a mail stack: the banner of each SMTP port and TLS on the IMAP and submission ports. If an
  outbound port is blocked where you test from, test it from the host and say so.

Write the probes as a small script in the scratchpad and keep its output: the same script runs
again after the deploy, and `diff` is the check.

## 4. Back up

- A database or a file store: a consistent backup. Stop the container for the copy (a cold backup)
  when a few seconds of downtime are acceptable, or use the tool of the software (`pg_dump`, the
  stack's own backup script).
- Put the backup where `reference.local.md` says, with a date in the name. A backup that holds
  mail or user data is readable by root only (`chmod 700` on the folder).
- Check the size of the backup. An empty or tiny archive is not a backup.

## 5. Test the new version on a copy

Never point a test container at the real volume.

1. Copy the volume into a new volume, with the real one mounted read-only.
2. Start the new image on the copy with `--network none`, with the same environment as production.
   Pass secrets through a file created with `umask 077`, and shred it at the end.
3. Check from inside the container: health, schema migrations in the log, the same anonymous
   refusals, one authenticated write, read and delete, the same users and permissions, no error
   in the log.
4. Remove the test container and the copy, even when the test fails (a `trap` on exit).

If the test fails, stop and report: production is untouched.

## 6. Deploy through the platform

- Change the version where the platform keeps it (an image field, a tag variable in the
  environment, the tag line of a compose file). Change only that line. Show the diff of the line,
  never the whole file or environment: they hold secrets. Shred every file that held them.
- A stateful service on one volume deploys **stop-first**. Start-first runs two instances on the
  same data for a moment.
- Wait for the platform to report the deployment done, then for the container healthcheck. A
  reverse proxy can answer 404 until the container is healthy: that gap is the healthcheck
  interval, not a failure. Measure it and report it.
- If the platform API refuses you (401, 403), give the user the exact steps. Never work around the
  API by writing to the platform's database.

## 7. Verify, or roll back

1. Run the probe script again and `diff` it with "before". Any difference is a failure.
2. Check the running version inside the container, the container health, and the logs since the
   start.
3. Do one real write through the path the application uses (its own key, its own endpoint), read
   it through the public path, then delete it.
4. On any failure: put the previous version back the same way, deploy, run the probes again, and
   report. If the new version migrated the data, restore the backup.

## 8. Close the loop

- Scan the image now in production. Name the CVE of the ticket and say whether it is gone.
- Comment on the ticket: release and date, what the notes changed, the scan before and after, the
  backup path, the test on the copy, the probes before and after, the downtime measured, and how to
  roll back. Tick the checklist. Close the ticket only when the scan shows the finding gone.
- Remove the old data (an old volume, an old image) only after a few days without problems, and
  only with an approval for that removal: it cannot be undone.

## Important

- Never print secrets. Never run a command that dumps a whole environment or config file.
- Never prune images or volumes broadly. Remove one named object after you checked nothing uses it.
- A command that only reads (`--help`, a status) can still change files: read what a script does
  before you run it with `sudo`.
