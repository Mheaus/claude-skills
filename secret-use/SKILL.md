---
name: secret-use
description: Use a secret stored in LastPass — an API token, a password, a database URL, a key — to run a command, write a config file, fill the macOS keychain or the clipboard, without the value ever appearing in the conversation. Use when a task needs a credential, when the user says "le token est dans LastPass", "prends le mot de passe de X", or when a command fails for a missing credential.
argument-hint: <which secret, and what for>
---

Read `~/.claude/skills/lastpass/SKILL.md` first. Its rule applies here: a secret
value never reaches stdout or stderr.

```
LP=~/.claude/skills/lastpass/scripts/lp
```

## Steps

1. Find the item. Use `"$LP" ls` or `"$LP" ls FOLDER`, then `"$LP" info ITEM` to
   check the username, the URL and the fields. If no item fits, or two items can
   fit, ask the user which one. Do not guess.
2. Choose the narrowest sink:
   - **One command:** `"$LP" run VAR=ITEM -- cmd args`. This is the default.
     The value lives only in the environment of that command.
   - **A tool that reads a file** (kubeconfig, service account JSON, `.pgpass`):
     `"$LP" file ITEM#notes PATH`. Delete the file after use if it is temporary.
   - **A tool that reads the keychain** (for example the gandi skill):
     `"$LP" keychain ITEM SERVICE`.
   - **The user must paste the value** into a web form or an app:
     `"$LP" clip ITEM`, then tell them that it is in the clipboard for 45 s.
3. Report what you used by name or id, never by value.

## Patterns

```bash
# A token for one API call. Single quotes delay the expansion to the child shell.
"$LP" run TOKEN=ITEM -- sh -c 'curl -sf -H "Authorization: Bearer $TOKEN" https://api.example.com/me'

# Two values from one item.
"$LP" run PGUSER=ITEM#username PGPASSWORD=ITEM -- psql -h host -d db -c 'select 1'

# A tool that reads its own environment variable.
"$LP" run GITHUB_TOKEN=ITEM -- gh api user --jq .login

# A remote command over SSH. Send the value on stdin, never in the command line.
"$LP" run V=ITEM -- sh -c 'printf %s "$V" | ssh host "cat > ~/.secret && chmod 600 ~/.secret"'
```

## Traps

- With `sh -c "... $TOKEN ..."` (double quotes), your own shell expands `$TOKEN`
  before `lp` runs. The variable is empty there, so the call fails. Always use
  single quotes around the `sh -c` script.
- Do not write a secret in a Dokploy, GitHub or CI config with a tool that prints
  the config back. Use the API call that sets the secret, and print only its
  status.
- A `.env` file in a repo: check `git check-ignore PATH` before `lp file`.
