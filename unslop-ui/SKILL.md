---
name: unslop-ui
description: "Take a screen from generic to meaningful, in one pass that orchestrates the other design skills: cut the AI slop, put friction where the stakes deserve it and remove it elsewhere, commit to a point of view that belongs to this product, then finish the craft. Use to unslop or de-slop a UI, to redesign a screen that looks AI-generated, generic, vibe coded or soulless, to give an interface personality or meaning, or to decide where a flow must slow the user down (confirm, undo, review of AI output, deliberate choice). For a quick list of smells only, use `ui-smells`. Triggers on: unslop, de-slop, AI slop, looks AI-generated, generic, template look, vibe coded, soulless, give it personality, meaningful UI, motivated friction, good friction, positive friction, too smooth, too easy to click, are you sure, confirmation dialog, undo, accept all."
argument-hint: "[audit] [paths, URL or description of the screen]"
---

# Unslop UI

> Slop is what appears when nobody decided. To remove it, decide.

A generated screen is smooth twice. It was smooth to **make**: each choice is the first one that
came. It is smooth to **use**: every action has the same weight, so nothing seems to matter. This
skill puts resistance back in both places, but only where it has a reason:

- **Friction in the making**, for you: do not accept your first answer without a reason (step 4).
- **Friction in the use**, for the user: slow down the few moments that deserve it (step 3).

One test applies to everything, in both directions:

> **Motivated** means that you can finish this sentence with a fact about this product:
> "This is here because the user ___." If you cannot, cut it. This applies to a glow, a card, a
> confirmation dialog and a clever layout alike.

## Modes

| Request | What to do |
|---|---|
| `audit`, "review", "what do you think" | Steps 1 to 4 as findings. Change no file. |
| "unslop this", "fix", a path or a URL | All the steps, on that scope. Default scope: the UI files that the branch changed. |
| One action or one flow: "do I need a confirmation here?" | The stakes line of step 1, then [`friction.md`](friction.md). Nothing else. |
| A screen that does not exist yet | Steps 1, 3 and 4 before you write code, then build, then 2, 5 and 6 on the result. |

Keep the scope. A pass on one screen is not a redesign of the product.

**Work already in progress:** do not redo a step that is done. Write the four lines of step 1 anyway,
because steps 3 and 6 use them, then do the steps that are missing.

**Many screens:** do not repeat the whole pass on each one.

- Steps 1 and 4: one time for the set. All the screens share the same bet.
- Step 2: one time on the shared components, then a fast sweep of the strings of each screen.
- Step 3: one list for the set, by **action and state of the object**, not by screen. The same action
  must have the same weight everywhere.
- Step 6: on the main screen, on each screen with an action of rung 3 or more, and on one screen
  of each other type.

## The pass

The order matters. There is no point in polishing an element that step 2 deletes, or in styling a
flow that step 3 changes.

### 1. Ground

Write four lines before you touch anything. Take the answers from the code, the ticket, the copy,
the real data and `DESIGN.md` or the theme if they exist.

- **Who, and when:** the person and the moment. "A warehouse worker, standing, one hand free."
- **The one job** of this screen.
- **What is at stake:** what a mistake costs here, and who pays for it.
- **The material:** what only this domain has. Its objects, its units, its vocabulary, its documents.

If you cannot fill the first or the third line, ask the user one question. Every later step
depends on them. An existing design system is a decision that somebody made: work inside it.

### 2. Cut

Do the pass of [`../ui-smells/SKILL.md`](../ui-smells/SKILL.md): its eight smells, its materials and
its checklist. For more visual tells, read `../emil-unslop-design/SKILL.md` if it exists.

Do not cut a step, a warning or a confirmation here. Step 3 judges them.

### 3. Weigh

Read [`friction.md`](friction.md). List the actions of the screen and give each one its weight:
most must get **lighter**, one or two can get **heavier**. A screen where no action deserves
friction is normal. Do not add some to complete the step.

### 4. Commit

A screen without smells is only quiet. It still needs a point of view. If `../emil-unslop-design/SKILL.md`
exists, read its section "Looking designed by someone" first.

For each of these five decisions, write one line: *the default I would produce → what this product
needs → the choice*.

1. The structure of the page
2. The main component: how the central object of the domain looks
3. The type
4. The color
5. The words of the main heading and the main action

Rules:

- **The default can win**, if you can say why. Familiar is right for controls, navigation and forms:
  people must not learn a new checkbox. Spend the originality on the central object.
- **The choice must come from step 1**, not from a mood. "Editorial" and "brutalist" are moods. "The
  delivery note has three columns, so the screen has them too" is a reason.
- **One bet.** Put the originality in one place, and keep the rest calm so that people see it.
- **The opposite of a cliché is a cliché.** Check the choice against smell 8 of `ui-smells`.

If two directions are both defensible and the screen matters, show both to the user (skill `ideas`
or `emil-prototype` if they exist, two static versions if not). If the user has only a mood and no
direction, tell them that they can run `/emil-get-creative`.

### 5. Finish

Open only the skills that the changes need. If one is absent, use the last column.

| Changed | Read | If absent, at least |
|---|---|---|
| Words | `emil-unslop-writing` | Read each string aloud, as the user. |
| Color | `emil-color` | Text contrast of 4.5:1. The accent only on what is active or actionable. |
| Type | `emil-typography` | A short scale. Lines under about 75 characters. |
| Cards, borders, shadows | `emil-surfaces` | Remove the frame first. Add it back only if the group becomes unclear. |
| Forms, buttons | `emil-forms-and-inputs` | Labels, visible focus, Enter submits. Targets of 44px for touch; a mouse-only control can be smaller. |
| Delay, hold, drag, undo timer | `emil-interaction-details` | A keyboard equivalent. The timer pauses on hover and focus. |
| Motion | `animate` | Motion only for a change of state. Respect `prefers-reduced-motion`. |
| Alignment, details | `ui-polish` | Look at the screen at 100% and at 200%. |

If another skill, a critique or a reviewer asks for a confirmation where `friction.md` asks for an undo,
`friction.md` wins. A rule of the project or a request of the user wins over both.

### 6. Prove

Look at the **rendered** screen, at mobile and desktop width, with ugly data: a very long name, a large
number, an empty list, an error. If you cannot render it, say so in the report. Then do four tests:

- **Origin:** hide the logo and the product name. Someone from the domain must still recognize what
  the screen is for and who it serves. If not, go back to step 4.
- **Delete:** remove each element in thought. If nothing is lost, remove it for real.
- **Hurry:** do the main job fast, for the tenth time today. If something slows you down, it must be
  on the list of step 3.
- **Slip:** click the worst button by mistake, in each state of the object (draft, sent, paid). The user must be able to come back, or must have been
  stopped before.

## Report

Keep it short, in the language of the user:

1. **Cut:** what is gone.
2. **Lighter / heavier:** each action whose weight changed, with its reason.
3. **Committed:** the bet, and the fact of step 1 that it comes from.
4. **Kept on purpose:** what looks like a smell but has a motive.
5. **To decide:** the changes of behavior that you propose but did not apply.

An added step in a flow that already ships goes in line 5, unless the user asked for it. It
changes the product, not only its look.
