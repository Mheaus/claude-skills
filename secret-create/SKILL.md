---
name: secret-create
description: Create or rotate a secret in LastPass — generate a strong random password, or save a token that a command or an API returns (a new API key, a database password, a webhook secret) — without the value ever appearing in the conversation. Use when a task produces a credential that must be kept, when you set up a new service, or when the user asks to rotate a secret.
argument-hint: <name of the secret, and where it comes from>
---

Read `~/.claude/skills/lastpass/SKILL.md` first. Its rule applies here: a secret
value never reaches stdout or stderr.

```
LP=~/.claude/skills/lastpass/scripts/lp
```

## Name the item

Use a name that tells who uses it and where: `<service> <env> <role>`, for example
`postgres prod app` or `stripe staging webhook`. Without a `/`, the item goes in
`$LP_FOLDER`. Put `--username` and `--url` on the item when they exist. The next
agent finds the item faster.

## Generate a random value

```bash
"$LP" new "service env role" 40 --username app --url https://service.example.com
"$LP" new "service env pin" 16 --no-symbols   # for a system that refuses symbols
```

The output gives only the id. Then use the value with the secret-use skill. For
example, set it on the service with `"$LP" run`.

## Save a value that a command returns

Pipe the output straight into `lp put`. Extract the field with `jq -r` in the same
pipe, so the full answer never prints.

```bash
some-cli create-key --json | jq -r .secret | "$LP" put "service env api key"
"$LP" run T=ADMIN_ITEM -- sh -c 'curl -sf -H "Authorization: Bearer $T" -X POST https://api.example.com/keys' \
  | jq -r .token | "$LP" put "service env deploy token"
```

If the command fails, `pipefail` stops the pipe and `lp put` refuses an empty value.
Check the exit code. Do not save a partial answer.

## Rotate a secret

1. Find every user of the old value first: apps, CI, other servers. Ask the user
   if you cannot find them all.
2. Say the plan to the user and wait for a yes. A rotation breaks every user that
   you did not update.
3. Run `"$LP" info ITEM`. If its `id` is `"0"`, the item is too new to
   change. Wait some minutes. Do not change the service before this check passes,
   because a refused save loses the new value.
4. Make the new value on the service, and save it in the same pipe:
   `... | FORCE=1 "$LP" put ITEM`.
5. Update each user with `"$LP" run`, then check each one.

## Never

- Never let a command print a new key "so the user can copy it". Save it, then use
  `"$LP" clip` if the user needs to paste it.
- Never create a second item for a value that has an item. Use `FORCE=1` on the
  existing item, after the confirmation above.
