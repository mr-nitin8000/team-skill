# Slop signs

Marks that make a screen look machine-made, each with its fix. Read by the Designer, Design QA, the unslop pass in screens mode and the Lean Verifier.

Adapted from the "unslop" skill by Damir Sokolovsky (CC BY 4.0). Condensed, rewritten and changed for this loop. See `CREDITS.md`.

## What wins

A project's real brand (logo file, brand color, typeface) and a design link the user gave win over this list. A mockup or design spec made inside the loop does not: a sign in it is a finding. A violet to blue gradient, sparkles or glow are not a brand unless the user or the project's brand files say so. When you keep a sign for the brand, write why.

## Script and eyes

`node <SKILL_DIR>/scripts/slopcheck.mjs <files or folder>` catches part of the color, type, spacing, emoji and motion signs. A clean run is not a pass. Look at the rendered screen for the rest. To keep a listed value on purpose, add `slop-allow <rule>: <reason>` in a comment on or above the line. The reason names the brand or the design link. Any other reason is a finding.

## Color and surfaces

- Hue to hue gradient, gradient text, color wash, blob -> one neutral surface, solid text
- Colored glow or shadow, neon border, glass card -> raised surface with a hairline (text color at 6 to 10%)
- Many tints of one hue for text -> three roles: primary, secondary, muted
- Everything highlighted -> one accent, once or twice a screen, 4.5 to 1 contrast
- Tinted surfaces in an app or dashboard -> neutral surfaces, color in the content

## Type

- Weight 700 and up -> 400 and 500, 600 at most. Size and color make the hierarchy
- Uppercase tracked labels, italic emphasis, tight small text -> sentence case, normal spacing
- Mixed number formats -> one format, tabular figures

## Icons and spacing

- Emoji or sparkle as icon or decoration -> one line icon set, 16 or 18 px, 1.5 stroke, text color, or nothing
- One-off values such as 13px, uneven sibling padding, unequal rows -> 4 px grid (4 8 12 16 20 24 32 40 48 64 80 96 128), one value for equal things
- Group closer to its neighbour than to its own items -> tighter inside, wider between

## Copy

- Greeting headline, exclamation mark -> the page or period as title
- Hype words, "AI-powered", unproven claims, invented data -> plain facts and plausible data
- "+12%" alone -> "+12% vs last month". "Search anything..." -> "Search". No period on labels

## Components and layout

- Glowing or everywhere pills, "New" and "PRO" badges -> quiet text
- Every element a pill -> controls 8 to 10, cards 12 to 16, inner radius = outer minus padding
- Rows of identical cards, a mini chart in every stat card -> label, figure, change. One main chart, varied widths
- Rainbow or glowing charts -> muted grid, one accent on what matters
- Gradient logo tile or orb -> product name plus a flat mark
- Three or more competing buttons -> one primary, at most one secondary
- App shrunk to a narrow centred column -> real app proportions, sidebar 240 to 280, fluid content

## Landing pages and heroes

- Pill badge above the headline -> remove
- Headline that fits any product -> what this product does, for whom, in its own nouns
- Everything centred and stacked -> asymmetric split, or text over a large product view
- Chips, avatars or stars under the buttons, "Trusted by 10,000+" with no source -> remove, or ask
- Blobs, orbs, nebulas, robots, brains, glowing grids -> a real product preview or one image from the product's world
- Emoji feature cards with vague lines -> fewer features, concrete copy
- Empty box or labelled placeholder as the visual -> a product preview built in code
- Dead empty band in the first screen -> compose it as one

## Motion

- Endless pulse, ping, float, shimmer on what is not loading or live -> static
- `transition: all`, hover that scales a card, bounce -> name color, opacity, transform. Tiny scale on press
- Everything flying in on load -> one short fade and rise
- Animated width, height, top, left -> transform and opacity

## Template look

Clean is not enough. These mean nobody made a decision:

- Grey page, default font, white text, brand color on one button, for a product whose world is warm or bright
- A headline or screen that still fits if you swap the product name
- No moment (one place with rich color and detail drawn from the product) and no signature detail
- Every product getting the same layout, type and palette

Fix by pushing the direction (copy, moment, signature, neutral tint, type), never by adding decoration.

## Starting values

Keep a good existing system. Otherwise:

| Item | Value |
|---|---|
| Dark page, card, raised | `#141415` `#19191b` `#232325`, tint toward the world on landing pages |
| Dark text roles | `#ededed` `#a1a1a6` `#85858b` |
| Light page, card, raised | `#fafafa` `#ffffff` `#f4f4f5` |
| Light text roles | `#171717` `#525252` `#737373` |
| Light shadow | `0 1px 2px rgba(0,0,0,.05)`, floating `0 8px 24px rgba(0,0,0,.06)` |
| Type sizes | meta 12, secondary 13 to 14, body 14 to 16, page title 28 to 36, hero 56 to 72 (36 to 44 phone) |
| Motion | values in section 5 of `rules/ui.md`, one easing curve |
