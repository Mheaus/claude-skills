# Motivated friction

Friction is any cost between an intention and its result: a click, a wait, a field, a line to read, a
choice. "Remove all friction" is a default like the purple gradient. The right question is **who
benefits from this cost**.

- The user benefits: keep it, or add it.
- Nobody benefits: remove it.
- Only the company benefits: it is a dark pattern. Remove it, or report it.

## First, remove

Attention is a budget. Friction at an important moment works only if the rest of the screen is
light. Before you add any, remove:

- the confirmation of an action that the user can undo;
- a field whose answer the system already has;
- a choice with one sensible answer: apply it, and let the user change it;
- a modal for something that can happen in place;
- an intermediate screen that only announces the next one.

## The five motives

Friction must have one of these motives. If it has none, do not add it.

| Motive | The moment | Example |
|---|---|---|
| **Protect** | A mistake is costly or permanent. | Before it sends to 4,200 people, the screen shows the recipients and one real message. |
| **Decide** | The choice belongs to the user, and a default would make it for them. | No plan is preselected. The two options show what each one gives up. |
| **Verify** | A machine produced it, and a person answers for it. | The extracted amounts that are uncertain need a look, one by one. There is no "Accept all" on those. |
| **Think** | The effort is the value. | The user writes their own estimate before they see the suggested one. |
| **Mark** | Something ends or starts, and it must feel so. | To close the month shows what gets locked, and then a closed state that looks different. |

## The four conditions

A motive is not enough. All four must be true:

1. **Specific.** It gives information that the user did not have. "Are you sure?" gives none.
   "Deletes 12 invoices, 3 already sent" does.
2. **Rare.** People stop reading what they see every day. If the action is frequent, make the mistake
   repairable instead.
3. **Proportional.** The cost for the user is smaller than the cost of the mistake.
4. **Honest.** The user can see the way out, and the way out is as easy as the way in.

## The weight depends on the state

Weigh the action **on this object, in this state**, not the button. To cancel an unpaid order is
reversible: undo is enough. To cancel a paid order moves money: it needs its own screen, with the amount
to choose and the list of what will happen. The same light button on both is a bug.

For each action, list the states of the object and give a rung to each one.

## The ladder

Take the **lowest** rung that does the job.

| Rung | Form | When |
|---|---|---|
| 0 | Nothing | The action is harmless or trivial to reverse. |
| 1 | **Undo** | The action is reversible, or you can delay its real effect for a few seconds. |
| 2 | **Say it on the button** | The user must know the effect: `Send to 4,200 people`, not `Confirm`. |
| 3 | **Show before** | The effect is hard to imagine: a preview, a diff, a list of what changes. |
| 4 | **Stop and confirm** | Irreversible, and limited to the work of the user. The dialog names the object and the loss. |
| 5 | **Deliberate gesture** | Irreversible and serious: type the name of the object, or hold the button. |
| 6 | **Time or a second person** | Other people pay for the mistake, and it is hard to repair: a scheduled effect that can be cancelled, an approval. For access to the account of another person: a reason, a time limit, and a notice to that person. |

Undo comes before confirm. A confirmation asks the user to be right in advance; undo lets them be
wrong. Use a confirmation only when a true undo is impossible. An "Undo" that does not restore
everything is worse than none.

## Friction of attention

Friction can also be visual: a page that asks for a slower reading. It is legitimate when the user came
to **read, compare or choose**, not to operate:

- one item at a time instead of a grid, when each one deserves a judgment;
- the full text instead of a summary, when the detail is what matters;
- an empty area around the only decision on the page;
- the raw figure and its source instead of a score or a gauge.

It never applies to legibility, contrast, navigation or the size of targets. A page that is hard to
read is not demanding. It is broken.

## Refuse

- **Performed effort:** a fake delay, "Analyzing your data…" on an instant result, a progress bar that
  measures nothing. This is slop that moves.
- **Ritual confirmation:** the same dialog for every action, or a checkbox "I understand" that nobody reads.
- **The trap:** a cancellation that is harder than the subscription, a refusal in gray, a guilt
  sentence ("No, I prefer to lose money").
- **The punishment:** a blocked paste in a password field, a form that empties after an error.
- **Friction as an excuse:** a slow or confusing screen that somebody calls "intentional" afterward.

## Accessibility

- A hold, a drag or a slide needs an equivalent with the keyboard and with a single click.
- A time limit on undo pauses on hover and on focus. If the loss is serious, the way back stays
  available elsewhere: a trash, a history.
- A dialog puts the initial focus on the safe action, and Escape cancels.
- Color is never the only sign of danger.

## What to write down

For each action whose weight changes, one line:

`action + state of the object → current rung → new rung → motive → what the user knows now that they did not know before`

If the last part is empty, the friction is not motivated.
