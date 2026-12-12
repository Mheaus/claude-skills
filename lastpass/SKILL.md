---
name: lastpass
description: Shared rules and the `lp` helper for LastPass secrets — login state, how to name and find an item, and the rule that a secret value never reaches a tool output. Load it before any LastPass work; the skills secret-use, secret-create and secret-exchange build on it.
---

You reach LastPass only through the `lp` helper in this skill folder. Do not call
`lpass` yourself, except for the read-only `lpass status`.

```
LP=~/.claude/skills/lastpass/scripts/lp
"$LP" --help
```

## The rule: a secret value never reaches stdout or stderr

The output of every tool call goes into the transcript. It can also go to a Slack
relay. A value in the transcript is a leaked value.

- Never run `lpass show --password`, `--notes`, `--field`, `--all`, `--json` or
  `lpass export` in a way that prints. `lp` has no print mode on purpose.
- Never `echo`, `cat`, `env`, `printenv` or `set -x` near a secret.
- Never put a secret on a command line (`-p VALUE`, `--token=VALUE`). Other
  processes can read the process list, and the shell history keeps it.
- Before you run a command under `lp run`, make sure that the command does not
  print its environment or its credentials (for example `curl -v` prints the
  `Authorization` header).
- If a value leaks by accident, tell the user at once. Say which item leaked, and
  propose a rotation with the secret-create skill.

Values that you can print: item ids, names, folders, usernames, URLs, field names,
dates. `lp info ITEM` prints only these.

## Unlock: Touch ID, or the user

`lp` needs an unlocked vault. The lpass agent locks it again 1 hour after the
last unlock (`LPASS_AGENT_TIMEOUT`). You must never ask for the master password or
the MFA code, read them, or type them.

**With [lpass-touchid](https://github.com/sakuga-software/lpass-touchid)** (`lp`
uses `~/.local/bin/lpass-touchid` when `LPASS_ASKPASS` is not set):

1. Run `"$LP" unlock`. It logs in again or wakes the agent. The user sees a
   Touch ID prompt that closes after 60 s.
2. Before you run it, tell the user in one line that a Touch ID prompt comes, and
   for what. The user must know why they touch the sensor.
3. If `lp` says that Touch ID was refused or timed out, do not retry in a loop.
   Retry once after the user answers. If the user is away (Slack), tell them in
   one message what is blocked, and wait.

Never run `lpass-touchid` with a prompt argument yourself: it prints the master
password. Only `lpass` calls it, through a pipe.

**Without lpass-touchid**, ask the user to run
`! lpass login --trust <their LastPass email>`, then wait. `! lpass ls` cannot ask
for the master password.

`lp status` never shows a Touch ID prompt. Every other subcommand can.

## Items

- `ITEM` is an exact id, an exact `Folder/Name` path, or an exact name. If more
  than one item matches, `lp` stops and lists the matches with their ids. Then
  use the id. Never pick one at random.
- `ITEM#FIELD` selects a field: `password` (default), `username`, `url`,
  `notes`, or the name of a custom field.
- A new name without `/` goes in the folder `$LP_FOLDER`, default `Claude`.
- A value with a newline (a PEM key, a JSON credential file) goes in the notes.
  Read it back with `ITEM#notes`.

## Subcommands

| Subcommand | Use |
|---|---|
| `status` | Print `unlocked` or `locked`. Never asks for Touch ID. |
| `unlock` | Log in again or wake the agent, with Touch ID. |
| `ls [FOLDER]` | List `id`, path and modification time. |
| `info ITEM` | Show the metadata of one item, never a value. |
| `run VAR=ITEM[#F]... -- CMD` | Run `CMD` with the values in its environment. |
| `file ITEM[#F] PATH` | Write the value to a file in mode 600. |
| `keychain ITEM[#F] SERVICE` | Copy the value to a macOS keychain item. |
| `clip ITEM[#F]` | Copy the value to the clipboard for 45 s. |
| `new NAME [LEN]` | Create an item with a random value. |
| `CMD \| put NAME` | Save the output of `CMD` as an item. |
| `ask NAME [MESSAGE]` | Open a hidden-input dialog for the user, and save the answer. |
| `mv ITEM FOLDER` | Move an item. |
| `rm ITEM` | Delete an item. |

`FORCE=1` lets `put`, `ask` and `file` replace a value. `DRY=1` prints the plan
of `new`, `put`, `ask`, `mv` and `rm`, and stops.

## Traps, all confirmed against the live account

- **A new item has the id `0` at first.** After each upload, the lpass uploader
  downloads the full vault again, and the item gets its real id. `lp` waits for
  the uploader. If LastPass throttles the download, the id stays `0`:
  - reads still work, because `lp` then uses the path;
  - `put` with `FORCE=1`, `mv` and `rm` refuse the item. Do not work around this.
    `lpass edit` with a name creates a duplicate, and the server refuses the id `0`.
    Retry some minutes later, or ask the user to do the change in the app.
- **LastPass throttles full downloads.** Each write causes one full download.
  Many writes in a short time make the server answer
  `Error: HTTP response code said error`. Then stop for some minutes. Do not
  loop on retries, and never delete `~/.lpass/blob` to force a download.
- **`lpass add` removes the spaces at the start and the end of a value.** `lp put`
  refuses such a value instead of saving a changed value.
- **`lpass sync` does not download the vault.** It only waits for the uploads.
- **After an update of lastpass-cli, lpass-touchid refuses `lpass`.** The error says
  `no valid signature with the hardened runtime` or `is not a trusted lpass`. The
  new binary must be signed again and trusted. Tell the user that a Touch ID prompt
  `trust the lpass binary at …` comes, then run `lpass-touchid harden`.
- **A refusal that names another caller** (a shell, a script) means that something
  called `lpass-touchid` directly. Do not work around it. Tell the user.

## Confirm first

Ask the user before you:

- replace a value (`FORCE=1`) — the old value is lost for the services that use it;
- delete or move an item;
- write a secret to a file inside a git repo. Check `git check-ignore PATH` first.

## Local reference

Read `reference.local.md` in this folder if it exists. It holds the local choices:
the LastPass account, the default folder, the shared folders. If it is missing, use
the defaults above and ask the user only when a choice matters.

## Setup on a new machine

```
nb install lastpass-cli   # or brew install lastpass-cli
lpass login --trust <email>
```

Then, for Touch ID, install lpass-touchid (see its README), run
`lpass-touchid harden`, then `lpass-touchid setup`, and export `LPASS_ASKPASS` in
the shell profile. `setup` reads the master password: the user must run it.

Each machine needs its own login and its own `setup`: the sealed password works
only with the Secure Enclave of the Mac that sealed it.
