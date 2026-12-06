# UI rules

Read by the Design Reader, the Frontend Dev, Design QA, the unslop pass and the Fixer when it works on screens.

## Contents

1. Building the interface
2. Component states
3. Responsive behaviour
4. Accessibility
5. Motion
6. Visuals: overview, charts and pie charts
7. Icons

## 1. Building the interface

Written for a React app with server rendering and a component library. The UI stack itself is named in `rules/project.md`. In another stack, apply the same ideas.

- Server components by default. Add `use client` only on the interactive leaf.
- Fetch in async server components. Start independent requests together. Wrap slow parts in Suspense with a skeleton. Give each route a loading and an error file.
- Set caching on purpose for every fetch, and revalidate after a mutation.
- A server action is a public endpoint. It validates with the shared schema and checks session and permission inside, through the project's one action wrapper.
- Pass only the fields a client component needs.
- Load heavy parts such as charts and editors on demand. Virtualise lists longer than about 50 rows.
- Add library components the way the library documents, into one shared folder. Theme through semantic CSS variable pairs for light and dark. Never use raw palette classes in feature code.
- Variants through one variant definition per component. One-off class merges through the class helper.
- Pick the right primitive: an alert dialog for destructive confirmation, a sheet for a side panel, a dropdown menu for row actions, a command list for searchable choices, a table with a table library for sorting, one toast host in the root layout.
- Forms use a form library with the shared schema. Labels are always visible. Validate on blur. The error sits under its field and says the cause and the fix. On submit, focus the first invalid field.
- Live data arrives over a push channel such as server-sent events. Batch updates every 100 to 250 ms. Isolate live cells so one price change does not re-render a whole table.
- Safe toggles update optimistically and roll back on failure. Actions on money or orders never show success before the server confirms.

## 2. Component states

Every interactive component handles all of these. A missing state is a defect.

| State | Behaviour |
|---|---|
| Default | Resting look |
| Hover | Small surface or colour step. Nothing may be reachable by hover only |
| Focus | Visible ring, 2 px or more, on keyboard focus |
| Pressed | Feedback within 100 ms: a slight scale to 0.98 or a surface step |
| Selected | Clear without relying on colour alone |
| Disabled | Reduced opacity, real disabled semantics, and a tooltip that says why. A control that must keep focus uses `aria-disabled`. The `disabled` attribute drops focus, so move focus to a named element. Never require both |
| Read-only | Looks different from disabled. Text can be selected |
| Loading | See the table below |
| Empty | Says what will appear and offers the next action |
| Error | Beside its source. Says the cause and the recovery. Stays until resolved. Offers retry |
| Success | Short confirmation. A toast for 3 to 5 seconds that does not steal focus |
| Stale or offline | A badge that live data has stopped, with the data greyed |

Loading by length of wait:

| Wait | Show |
|---|---|
| Under 100 ms | Nothing |
| Up to 1 s | A subtle change on the control |
| 1 to 10 s | A clear loading state. A skeleton shaped like the content when the shape is known |
| Over 10 s | Progress, an estimate and a way to cancel |

A button that starts async work disables itself and shows progress without changing width. Never show a blank screen. Use one loading indicator at a time. When content arrives, fade it in without moving the layout.

Complex components get a small state machine in the design spec: states, events, transitions and what the UI shows in each state. No dead ends.

## 3. Responsive behaviour

- Design and build mobile first. Check at 390, 768 and 1440 px, and wherever the content breaks between them.
- Grid of 4, 8 and 12 columns. Side margin 16 px on phones and 24 to 48 px on desktop. One maximum content width.
- As width shrinks: drop columns, stack rows, move secondary content into a sheet, and fold low-priority actions into a menu.
- Sidebar navigation from 1024 px up. Top or bottom navigation below that.
- Touch targets are at least 44 by 44 px with 8 px between them.
- Body text is at least 16 px on phones. Shrink headings, not body text. Nothing under 11 px.
- No horizontal scroll on the page. Wide tables scroll inside their own container, or become cards on phones.
- Simplify a dense table or chart on a phone. Do not scale it down.
- Fixed bars reserve their own space and respect safe areas. Never disable zoom.
- Test each screen at every width, in both themes, with the keyboard only, at the largest system text size and on a slow network.

## 4. Accessibility

- Text contrast at least 4.5 to 1, large text 3 to 1.
- Every control has a visible label or an accessible name. Icon-only buttons have a label.
- Tab order follows visual order. Dialogs trap focus and return it on close.
- Colour is never the only signal. Pair it with text, an icon or a shape.
- Toasts and inline errors are announced to screen readers.
- Respect the reduced-motion setting.

## 5. Motion

Animate state changes that happen once or rarely. Never animate actions the user repeats in quick succession, such as live filtering. Nothing else snaps. Motion values are tokens shared by all components.

| Token | Value | Use |
|---|---|---|
| `--motion-fast` | 150 ms | Hover, press, focus, toggles |
| `--motion-base` | 200 ms | Menus, tooltips, dropdowns, inline messages |
| `--motion-slow` | 300 ms | Dialogs, drawers, page and tab changes |
| `--motion-chart` | 500 ms | First draw of a chart, number count-up |
| `--ease-out` | `cubic-bezier(0.2, 0.7, 0.2, 1)` | Things entering or responding to the user |
| `--ease-in-out` | `cubic-bezier(0.5, 0, 0.2, 1)` | Things moving from one place to another |

- Animate only transform, opacity and colour. Never width, height, position offsets, margin or padding. Never `transition: all`.
- Leaving is quicker than entering: about two thirds of the enter time.
- Entering elements rise 6 to 12 px while fading in. Dialogs scale up from 0.95.
- Stagger lists by 30 to 60 ms, for at most about six items.
- Nothing runs longer than 500 ms.
- No idle loops: no pulsing, bouncing, floating or shimmer that runs forever. Skeletons may shimmer while loading.
- Do not animate error messages in a way that delays reading them. Never animate actions the user repeats in quick succession.
- Motion never shows success before the server confirms and never delays an action on money or orders.
- With reduced motion on, remove movement and keep at most a short fade.

## 6. Visuals: overview, charts and pie charts

Every dashboard opens with an overview, then charts, then the detailed table.

| The question | Visual |
|---|---|
| What is the number right now? | Stat tile with the change and a small trend |
| How did it change over time? | Line or area chart |
| Which is bigger? | Bar chart, largest first |
| How does one whole split? | Pie or donut for up to 5 parts. Bars beyond that |
| How close to a limit? | Meter |
| What are the exact values? | Table with sort, search and export |

Rules:

- Build charts from the shared components: `ChartCard`, `LineChart`, `BarChart`, `PieChart`, `StatTile`, `Meter`. A feature supplies data and settings only.
- Every chart shows the exact value on hover and on keyboard focus. A table view sits behind every chart.
- Two or more series need a legend. A single series needs none because the title names it.
- Chart colours come from chart tokens: the blue family and neutral greys. Parts of one whole use one blue hue stepped by size. Green, amber and red are kept for status and always carry a label.
- Text on a chart uses text colours, never the series colour.
- Bars start at zero. One chart has one value axis.
- Lines are 2 px. Bars are at most 24 px thick with a rounded data end. Touching marks are separated by a 2 px gap in the surface colour. Gridlines are hairlines.
- Label sparingly: the end point or the extreme, not every point.
- Numbers use fixed-width digits.
- The first draw animates over `--motion-chart`. Live values glide to their new place.
- Every chart has a loading skeleton and an empty state.

## 7. Icons

- Icons from the one set named in `config.yml`, one size per context, usually 16 to 18 px with a 1.5 stroke, in a text colour.
- An animated icon is the same icon moved with the motion tokens, for key moments such as success, loading and alerts. There is no second icon set.
- No emoji as icons.

## 8. Screenshots

Images are costly. Capture failures, plus one shot per breakpoint per screen. Downscale: viewport width at most `screenshots.maxWidth` in `config.yml` (1280 desktop, 390 phone), jpeg at `screenshots.jpegQuality` (70) for review shots. Never put a passing screenshot into your context. Pass its file path only. A failing state gets its own shot. Everything else is one shot per breakpoint per screen, at most `screenshots.maxPerScreen`.
