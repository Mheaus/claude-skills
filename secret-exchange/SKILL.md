---
name: secret-exchange
description: Pass a secret between the user and the agent through LastPass, never through the chat. The user gives a secret with a hidden-input dialog or the LastPass app; the agent gives a secret back as an item name or in the clipboard. Use when the user wants to give you a password, a token or a key, when they start to paste one in the chat, or when they ask you to send them a secret.
argument-hint: <give|send> <what secret>
---

Read `~/.claude/skills/lastpass/SKILL.md` first. Its rule applies here: a secret
value never reaches stdout or stderr.

```
LP=~/.claude/skills/lastpass/scripts/lp
```

## If the user pastes a secret in the chat

Stop. Do not repeat it and do not use it. Tell the user that the value is now in
the transcript, and that the service must rotate it. Then use the flow below for
the new value.

## The user gives a secret to the agent

Choose the method by where the user is.

**At the Mac (terminal or desktop app).** Open a dialog with hidden input:

```bash
"$LP" ask "service env role" "Paste the API token for service (env). Claude will not see it."
```

The dialog stays open 10 minutes. The value goes from the dialog to LastPass. The
output gives only the id. If the user cancels, `lp` says so. Do not insist.

**Away (Slack, phone).** The dialog cannot reach them. Ask them to add the item in
the LastPass app, in the folder `$LP_FOLDER`, and to send you only its name. Then
`"$LP" info NAME` to check that the item exists and has a value.

**At the terminal, without a dialog.** The user can run
`! lpass add --sync=now "Folder/name"`. It opens their `$EDITOR`. The value does not
reach the transcript.

## The agent gives a secret to the user

1. Save it first (secret-create skill) if it is not in LastPass.
2. Send the item name and id. The user reads the value in the LastPass app or
   extension.
3. If the user needs to paste it now and is at the Mac:
   `"$LP" clip ITEM`. Tell them that the clipboard clears in 45 s.

Never send the value in Slack, in a PR, in Linear or in an email, even if the user
asks. Propose the item name. A shared LastPass folder can give it to another
person.

## Share with another person

Shared folders need a LastPass plan with sharing. The user manages the members
in the LastPass app. Move the item to the shared folder with
`"$LP" mv ITEM "Shared-folder"` after a confirmation. The shared folders are in the
local reference of the lastpass skill.
