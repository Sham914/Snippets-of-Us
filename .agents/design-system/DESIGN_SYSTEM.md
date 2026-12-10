# Snippets of Us — Design System ("Dashed Paper")

The source of truth for how the product looks and sounds. Read this before changing any UI.
Implementation lives in `frontend/app/globals.css` (tokens) and `frontend/components/ui` (primitives). If you change a value, change it here and there together.

## Idea

Snippets of Us is a place memories get *poured into*. The interface stays quiet, white, and plain so the photos are the only colour on the page. One motif carries the personality: **the dashed outline** — the shape of a space waiting to be filled. It frames the rooms list, empty states, and the upload drop area. Solid lines mean "content that exists"; dashed lines mean "room for more".

## Colour

Simple, neutral, one accent. Both themes are first-class (the header has a light/dark switch).

| Token | Light | Dark | Use |
|---|---|---|---|
| `paper` | `#FFFFFF` | `#0E0E0E` | Page background |
| `surface` | `#F4F4F4` | `#1A1A1A` | Table headers, hovered rows, quiet fills |
| `line` | `#E8E8E8` | `#2C2C2C` | Hairlines between rows |
| `text` | `#171717` | `#EDEDED` | Body text |
| `muted` | `#6B6B6B` | `#9A9A9A` | Secondary text, dashed outlines (at 50–60% opacity) |
| `ink` / `on-ink` | `#000000` / `#FFFFFF` | `#FFFFFF` / `#000000` | Primary buttons (black, as in the landing design) |
| `dusk` | `#2F4BD8` | `#8197FF` | The only accent: focus rings, selection, upload progress |
| `danger` | `#C62828` | `#FF7B72` | Errors |
| `success` | `#1E7B4B` | `#4CC38A` | Confirmations |

Rules
- Never add a second accent. Photos supply the colour.
- Don't use `dusk` for decoration; it always means "this is active/selected/in progress".
- Colour is never the only signal: errors also carry text, selection also carries a checkmark.

## Typography

**Inter** (variable, self-hosted via `@fontsource-variable/inter` — no external font request, which keeps first load small). One family, hierarchy through size and weight.

| Role | Size / weight |
|---|---|
| Landing headline | 36–48px, 600, tight tracking, line-height 1.1 |
| Page title | 24px, 600, `tracking-tight` |
| Dialog title | 18px, 600 |
| Body / controls | 14px (16px for inputs on mobile to prevent iOS zoom), 400–500 |
| Secondary | 14px, `muted` |
| Numbers (counts, percentages, sizes) | `tabular-nums` |

Sentence case everywhere. No all-caps labels, except room codes, which are shown uppercase with wide tracking so they're easy to read aloud.

## Shape, spacing, motion

- Radius: 8px controls, 16px cards/containers (`--radius-card`), full-round for the floating "+" button and chips.
- Row height in lists: 52px. Control height: 40px (44px for primary form buttons). Touch targets never below 32px.
- Content width: max 1024px, 16px gutters on mobile, 24px from `sm`.
- Dialogs are bottom sheets on phones and centred cards from `sm` up.
- Motion only answers an action: dialogs opening, the progress bar. The upload bar's width is real bytes uploaded; the moving sheen on top only signals "still working". Everything respects `prefers-reduced-motion`.

## Components (primitives in `frontend/components/ui`)

Button (primary black, outline, ghost, danger; `loading` shows a spinner and disables), Input, Label, Checkbox, Dialog, Skeleton. Built shadcn-style on Radix, styled with the tokens above.

Shared patterns
- **Field**: label above, hint or error below. Errors use `role="alert"`.
- **EmptyState**: dashed container, icon, one-line title, one sentence of help, the next action as a button.
- **ErrorState**: danger-tinted solid outline, what happened, what to do, "Try again" when retrying can help.
- **Floating action button**: 48px circle, `surface` fill, bottom-right, "+" — creates a room (rooms list) or a memory pot (inside a room).
- **Upload label**: `Uploaded by {Name} at dd/mm/yy, hh:mm AM/PM` above each person's group of files.

## Voice

Plain, short, specific. Say what happened and what to do next.
- Buttons name the action: "Create room", "Join room", "Download all" — and the success message reuses the verb.
- Errors never apologise and never say "oops": "We couldn't find a room with that code. Check it and try again."
- Empty states invite: "No memory pots yet. Make a pot for a trip or a day out…"
- Don't use jargon. Users "join a room" and "add photos", not "authenticate" or "ingest".

## Accessibility floor

Visible focus ring (`dusk`, 2px) on every interactive element. Dialogs trap focus and close on Escape. Icon-only buttons have `aria-label`. Form errors are announced. Body text meets WCAG AA contrast in both themes. The media viewer supports arrow keys and swipe.
