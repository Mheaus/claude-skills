---
name: ui-smells
description: "Audit a screen for LLM UI smells — unmotivated flourish that only shows that the author knew how to make it — and cut them. Covers monospace eyebrows, context leakage in copy (the stack, the prompt or the database shown to the user), pulsing badges and fake telemetry, the indigo/aurora palette, card inception and fingernail tabs, emoji decoration, performative marketing copy, and the second-order \"tasteful AI\" look (cream paper, editorial serif, terracotta). Use for a quick check after you generate or change any UI, before a UI PR, or when asked for the smells of a screen. To unslop or redesign a screen in full (friction, point of view, craft), use `unslop-ui`, which runs this audit as one of its steps. Triggers on: UI smells, LLM smells, slop audit, unmotivated, eyebrow, kicker, overline, monospace label, `// 01 —`, LIVE badge, pulsing dot, ACTIVE, VERIFIED, SYSTEM READY, \"processed locally\", \"built with\", supercharge, unleash, elevate, seamless, empower, card in card, emoji headings, Fraunces, cream background, terracotta, glassmorphism, gradient text, bento grid."
argument-hint: [paths or URL]
---

# UI Smells

> A camera move that follows nothing is the director showing off. A flourish that communicates
> nothing is the same thing in software.

Every visual element must **orient the user, communicate state, or make the task easier**. Ask of
each one: *does this tell the user what the tool does, where they are, or what to do next?*
If the answer is no, the element is unmotivated. Cut it.

This skill is an audit with a fixed list. It judges decoration and copy, not the steps of a flow: a
confirmation or a deliberate slowdown is judged by [`../unslop-ui/friction.md`](../unslop-ui/friction.md).
For the second half — putting a point of view back into a screen that is now clean but generic —
continue with [`../unslop-ui/SKILL.md`](../unslop-ui/SKILL.md): do its step 1, then go on from step 3. If that skill opened
this one, go back to it. For copy alone, `emil-unslop-writing` goes deeper.

## Why models emit these smells

Knowing the cause tells you where to look.

1. **Statistical mean.** Unconstrained, each choice converges on the average tutorial page of
   2019–2024: purple gradient, rounded cards, Inter, three-column feature grid.
2. **RLHF flamboyance.** Hasty raters reward output that *looks* high-effort. Badges, glows and
   slogans score better than quiet function.
3. **Context leakage.** The model cannot separate the instructions it got from what the user
   must read. "Run it client-side" becomes a header that says "100% client-side WebAssembly".

## The pass

1. **Scope.** Default to the UI files that the current branch changed. If the user gave paths
   or a URL, use those. If a dev server or URL is available, look at the rendered screen, not
   only the source.
2. **Read every user-facing string first** (smells 2 and 7). Copy smells are the cheapest fix
   and the most frequent.
3. **Go through the eight smells below.** For each hit, note the file, the line and the smell.
4. **Subtract before you restyle.** Most hits are elements to delete, not to restyle.
5. **Fix**, then run the checklist at the end on the result. A fix must not bring a new smell
   (smell 8 is the usual trap).
6. **Report** a short list: what you cut, what you rewrote, and what you kept with the reason
   that motivates it.

Do not touch a smell that is a real requirement. A monospace serial number, a `LIVE` badge on a
real live stream, or a brand that is purple stay. The test is motivation, not the pattern.

## Materials for the fixes

When a fix needs a component or an image, take it from these sources. Do not hand-roll it.

### Components: HeroUI

- Build controls and surfaces with [HeroUI](https://www.heroui.com) (`@heroui/react`): `Button`,
  `Input`, `Select`, `Table`, `Modal`, `Tabs`, `Chip`, `Card`, and the others.
- Do not write a `div` with `border rounded-xl p-4 shadow-sm` when a HeroUI component or plain
  spacing does the job.
- Set the accent color and the radius in the HeroUI theme (`heroui()` plugin config), not with
  classes on each component. The theme is where smell 4 gets fixed.
- `Chip` and `Badge` follow smell 3: only for an exceptional state.
- If the project already uses another component library, keep it. Do not mix two libraries
  on one screen. Propose the move to HeroUI in the report.

### Placeholder content: fal

- If a screen needs an image (avatar, product photo, illustration, cover, empty state), generate
  it with the fal MCP: call `recommend_model` with the request, then the `next_call` tool it
  returns.
- Do not use gray boxes, `placehold.co`, picsum, random Unsplash URLs or emoji as images.
- Write the prompt from the product domain, with the same style for all images of a screen.
  An inventory app gets photos of real stock, not abstract 3D blobs (smell 4 in image form).
- Download each result into the assets folder of the project and reference the local file.
  Do not hotlink the fal URL.
- Generate only the images that the screen shows. Generation costs money: one batch with
  `submit_jobs`, not one call per retry.
- Placeholder text follows smell 7: realistic data of the domain, never "Lorem ipsum" or
  "John Doe".

## The eight smells

### 1. Monospace eyebrows and tactical furniture

- **Smell:** a tiny uppercase, letter-spaced, monospace label above each heading or card:
  `01 — OVERVIEW`, `// SYSTEM STATUS: OPTIMAL`, `ACTIVE | 37 UNITS`.
- **Fix:** delete it. If the heading `Project settings` says what the section is, it needs no
  `// 02 — CONFIGURATION MODULE`. Keep monospace for real terminal output, code, IDs and serial
  numbers.

### 2. Context leakage in copy

- **Smell:** the UI explains its build, its architecture, its brief or its data model:
  - "Built with Hugo. Written from Neovim."
  - "All files processed locally in your browser" on an internal utility.
  - "One campus. One app." — the client brief, verbatim.
  - "Real services, no mocks." in a test name or a description.
  - "Your upload is in the queue." / "Not processed yet." — the state of the server, not of
    the person.
  - `[Save 3 contacts as known people]` — the field `relation: known` turned into a label.
- **Fix:** read each string as the user. If the user does not care about the stack, the
  constraint or the field name, delete the string or say what it means *for them*
  ("Ready in about a minute").
- **Where to look:** strings that echo words from the prompt, the ticket or the schema.

### 3. Pulsing badges and fake telemetry

- **Smell:** green or blue pulsing dots and pills on things that do not change: `ACTIVE` on a
  profile that is always active when logged in, `VERIFIED` next to an internal logo, `LIVE`,
  `SYNCED`, `SYSTEM READY` on a static page.
- **Fix:** a badge marks an **exceptional state**: `Disconnected`, `Error`,
  `Syncing (3 items left)`. A normal, permanent state gets no badge. Animate a badge only for a
  background process that is in progress.

### 4. The purple and aurora monoculture

- **Smell:** an unprovoked `#6366f1` / `#8b5cf6` primary, 135° gradients, large blurred
  gradient blobs in the background, gradient text, glassmorphism.
- **Fix:** high-contrast neutrals and one deliberate accent from the brand. A flat, solid color
  in place of a gradient. Delete the blobs and the `backdrop-blur` that has nothing behind it.

### 5. Fingernail cards and card inception

- **Smell:** cards with a notch or a colored pill tab on the top edge; cards in cards in cards;
  a `repeat(auto-fit, minmax(280px, 1fr))` grid of identical bordered boxes
  (`border rounded-xl p-4 shadow-sm` everywhere).
- **Fix:** separate content with space, HeroUI `Divider` and type scale. Set a priority: the main
  workspace is large and asymmetric, the secondary details are compact. A container must have a
  reason — a selectable item, a draggable item, a separate surface.

### 6. Emoji and icon decoration

- **Smell:** `🚀 Fast performance`, `✨ Smart workflows`, `💡 Pro tip`, one emoji per nav item.
- **Fix:** no emoji in controls or headings. If an action needs an icon, use the one icon set
  of the project (Lucide, Phosphor, Heroicons…), one weight, and only where the icon adds
  clarity.

### 7. Performative marketing copy

- **Smell:**
  - Verbs: *elevate, supercharge, unleash, streamline, empower, unlock, transform*.
  - "Experience the power of task management with our cutting-edge intuitive interface."
  - "It's not just a dashboard — it's your command center."
  - A login screen with several slogans above the form.
  - A hint next to a button that repeats the button: `[Add a reference]` *"Add a reference to
    something whose value you know, then type its value."*
  - A disabled button labelled with an instruction: `[Select items to import]`.
- **Fix:** literal, plain copy.

  | Bad | Good |
  |---|---|
  | Supercharge your team's velocity with next-generation issue tracking. | Assign bugs, track progress, and ship updates. |
  | Welcome back, Alex! ✨ Ready to unleash today's potential? | Projects |
  | `[Add a reference]` + a sentence that explains it | `[Add a known value]`, no sentence |
  | `[Select items to import]` (disabled) | `[Import]` (disabled) + the selection count |

### 8. The second-order "tasteful AI" trap

- **Smell:** the over-correction away from purple, now its own average: oatmeal or cream
  background (`#FBF9F5`), editorial serif (Fraunces, Playfair, Cormorant) with JetBrains Mono,
  terracotta, clay or sage accents, `//` on tech headings.
- **Fix:** match the design language to the medium and the domain. An inventory tracker must
  not look like a 19th-century apothecary catalogue. If the project has a design system, use
  it. Check this smell on your own fixes too.

## Checklist before you ship

| Check | Pass | Red flag |
|---|---|---|
| Motivation | Each animation, gradient and border communicates state or hierarchy. | "It looked too plain without it." |
| Eyebrows | Monospace only for real terminal output or IDs. | `01 // OVERVIEW — ACTIVE` above an H2. |
| Telemetry | Badges only for dynamic, critical or non-default states. | Pulsing dot on a static item; `Verified` on an internal app. |
| Leakage | Copy talks about the user's task. | "Processed client-side", "Built with React hooks". |
| Voice | Plain nouns and verbs. | Elevate, unleash, supercharge, seamless, intuitive, empower. |
| Containers | Space and type contrast give the structure. | Twelve identical rounded bordered cards on a grid. |
| Icons | One icon set, each icon with a function. | ✨ 🚀 🔥 on headings and buttons. |

**Summary rule:** if a design choice exists only to show that its author knew how to make it,
delete it.
