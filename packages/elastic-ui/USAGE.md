# Using elastic-ui

Rules for building with the library, for people and for coding agents alike. How the library itself is made lives in `DECISIONS.md`; this is how to use it well in a project.

## What is the library's, and what is the page's

If you would use it unchanged in another project, it belongs to the library; if it says something about a subject, it belongs to the page.

- **The library** is how things look and behave: the parts, the engines without their content (AgentReplay plays any session, TerminalReplay any terminal), the visual language (tokens, tints, the diagram classes, `Diagram`), the generic layout (`article`, `side-by-side`, SidebarLayoutHeader), the behaviours (when something starts, when the scroll line shows) and these rules.
- **The page** is what is said: its text and order, each concrete diagram (drawn with the library's classes), each session's script, its data (a timetable, a navigation tree, the colours of its sections) and what only that site needs.
- **Storybook's examples** carry content only to show the parts working; how to explain a subject is decided in the project, not there.
- A drawing or a session that ends up repeated in two projects can move into the library as a part of its own; while it lives in one, it stays with the page.

## 1. Morph by default

Where there is a morphing version, use it. The library's personality is things turning into other things, and a plain panel appearing from nowhere is the exception, not the rule.

| For | Use | Fall back to the plain one when |
|---|---|---|
| A panel from a button | `PopoverMorph` | the trigger moves (in a scrolling list, a table row), or sits in a box that clips what overflows it |
| A short menu | `PopoverMorph role="menu"` + `PopoverMorphItem` | it has submenus or scrolls: `Menu` |
| A dialog | `DialogMorph` | there is no button to grow from (opened by the app, a route, a shortcut) |
| Picking one value | `Select`, or `Combobox` to type and filter | — |
| Picking a place in a tree (a section, a folder) | `NavTree selectable` in a `PopoverMorph`, closed on `@select` | — |
| Picking a date | `DatePicker`, or `Calendar` when the month is the page's content | — |
| An action that takes a moment (send, save, publish) | `ActionButton`: it gathers round while it works and widens into what happened; `variant="ghost"` with no fill at rest, in a header or among quiet actions; `size="icon"` for its icon alone | the amount done is known: `ProgressButton`, which fills |
| An action that cannot be undone (delete, reset) | `ConfirmButton`: it asks in its own place, in the danger colour | it can be undone: `tone="warning"` with `ArchiveIcon` for an archive, `tone="neutral"` for a sign-out |
| Two to four quick actions, each clear from its icon (share to…, react) | `SplitActions`: they pull out of the button as drops (`row`, `fan`), or it grows into a ring or a split column round them (`ring`, `column`) | they need words: `PopoverMorph role="menu"` |
| Cards that open | `ExpandableCard` in an `ExpandableCardGroup` | the content is a page of its own: link to it |
| A row of cards or photos to move through | `Carousel`: `per-view` (or `--carousel-per-view` with classes, to change it by screen width), `:arrows="false"` for dots only, a link beside the dots in its `end` slot | — |
| A picture with its caption | `Figure`: it opens where it is (`ImageView`) and the caption goes with it | the picture has nothing more to show: `:zoomable="false"` |
| A clip played in place | `Video`: the browser's own controls, metadata only until play, a 16:9 frame and a title and line under it | — |
| Picking the page's language | `LanguageSwitch`: an icon that unfolds into the languages, each named in its own language; `labels="hidden"` keeps only their marks | — |

Fields that open (Select, Combobox, DatePicker) grow out of themselves: their outline stretches down to hold the list or the month, and folds back once something is picked. Give them their width on the part itself (`<Select class="w-56">`), since it draws the outline; in a `Field` they fill it. In a DialogMorph, a Sheet or a PopoverMorph the box makes room for the open field on its own; don't put them in a box of your own that clips (`overflow-hidden`, `overflow-auto`), which would cut the list off.

In a row of quiet actions (a tree, a list's rows, a page's top bar), the triggers go ghost so nothing stands out at rest: `Button variant="ghost" size="icon"`, `DialogMorph variant="ghost" size="icon" trigger-label="..."`, `Sheet variant="ghost" size="icon" trigger-label="..."`, `PopoverMorph variant="ghost"` (`size="sm"` beside small Buttons, `size="icon"` for an icon alone), `ActionButton variant="ghost" size="icon"` and `ConfirmButton variant="ghost"` look alike until one is pressed.

```vue
<ActionButton
  variant="ghost"
  size="icon"
  icon="download"
  label="Download"
  working-label="Downloading"
  done-label="Downloaded"
  error-label="Not downloaded"
  :action="download"
/>
```

A PopoverMorph near a screen's edge keeps the screen's margin: its box moves sideways as it grows, and it opens upwards when there is no room below. `align` and `side` say where it goes when there is room. On a phone, give a panel that holds a list or a tree `fluid`, on `PopoverMorph` or `PopoverContent`: it fills the width less the margin, rather than floating beside a strip of page. Wider screens keep `--popover-width`.

A right-click menu is `Menu context`: its `MenuTrigger` opens the `MenuContent` at the pointer on right-click, and from the keyboard with the context-menu key or Shift+F10. Its items are the ordinary `MenuItem`s.

```vue
<Menu context :modal="false">
  <MenuTrigger as="div" tabindex="0">Right-click here</MenuTrigger>
  <MenuContent :side-offset="4">
    <MenuItem :icon="Pencil">Rename</MenuItem>
    <MenuItem :icon="Trash2">Delete</MenuItem>
  </MenuContent>
</Menu>
```

A trigger's label that can be long (a place's path, a file's name) goes in a `TruncatedText`, on a PopoverMorph with `shrink`: in a row with no room it shrinks with the row and the label is cut short, rather than pushing the row's other parts off the screen.

A tree to pick from is a `NavTree` with `selectable`: its items, and its groups with a `value`, are options rather than links, and every pick emits `select`, the moment to close the panel.

```vue
<PopoverMorph variant="ghost" size="sm" align="end" fluid shrink label="Where it goes">
  <template #trigger><Folder aria-hidden="true" /><TruncatedText>{{ placeName }}</TruncatedText></template>
  <template #default="{ close }">
    <NavTree v-model="place" selectable label="Where it goes" @select="close">
      <NavTreeItem value="unsure">Not sure</NavTreeItem>
      <NavTreeGroup label="Web client" value="web-client">
        <NavTreeItem value="unit-1">Unit 1 · HTML</NavTreeItem>
      </NavTreeGroup>
    </NavTree>
  </template>
</PopoverMorph>
```

```vue
<PopoverMorph role="menu" label="Actions">
  <template #trigger>Actions</template>
  <PopoverMorphItem :icon="Pencil">Rename</PopoverMorphItem>
  <PopoverMorphItem :icon="Trash2">Delete</PopoverMorphItem>
</PopoverMorph>
```

### Files on a calm screen

A big dashed `FileUpload` zone shouts on a page meant for writing. There, files are quiet: a ghost `PopoverMorph` in the bar (an "Attach" with a paperclip) holds a `FileUpload compact`, which is a small "Choose files" action and the list of rows. Over the whole editor a `FileDropZone` takes files dragged anywhere on it, with its quiet "Drop to attach" layer, and with `paste` those pasted with Ctrl+V; both arrive as `add`, which goes into the upload through its exposed `add`. Use the default zone when sending files is the page's job, and this when it is a side matter.

```vue
<FileDropZone paste @add="upload?.add($event)">
  <PopoverMorph variant="ghost" size="sm" align="end" fluid label="Attachments">
    <template #trigger><Paperclip aria-hidden="true" />Attach</template>
    <FileUpload ref="upload" v-model="files" compact :upload="send" />
  </PopoverMorph>
  <Textarea />
</FileDropZone>
```

## 2. One thing leads

On a screen, one movement draws the eye. When a morph is the main one, everything around it changes quietly.

- Don't animate an icon, a label or a badge on its own next to a morph that is already moving.
- Don't open two morphs at once, and don't start one while another is still landing.
- Prefer the library's ready-made animated pieces (ThemeToggle, CopyButton, BadgeCount) to animating details yourself.

## 3. Appearing, or becoming

Two different moments, two different movements:

| Moment | Use | For example |
|---|---|---|
| **Something appears**: content that was not there | `blur-in` and the wave, built into the parts | a group's items as it opens, a dialog's body, a menu's options, a list loading, a toast arriving |
| **Something becomes something else**: the same place, a new value | `TextMorph` | "Save" → "Saving…" → "Saved", "Follow" → "Following", "Pending" → "In review", 3 → 4 unread, "All (24)" → "All (8)", "Due in 3 days" → "Due in 2 days" |

The short rule: if the user just caused the change, or it is a value they follow, it morphs; if it is new content, it comes into focus.

On a touch screen, coming into focus is a plain fade: the blur is left out there (DECISIONS, Performance). Nothing to do on your side; the parts and `blur-in` handle it.

Neither, just replace it:

- Long text or paragraphs that change: morphing them is dizzying.
- Text on something already transforming (a button turning into a dialog): one thing leads.
- Values that change all the time (a live feed, a clock's seconds): a morph on every tick is noise.

```vue
<Button :icon="saved ? Check : Save" @click="save">
  <TextMorph :text="saved ? 'Saved' : 'Save'" />
</Button>
```

### Text that arrives in a stream

A model sends its answer in bursts and pauses; shown as it lands, it reads as jolts. `ChatStream` (inside `ChatMessage`) already smooths plain text. Anything else that streams (Markdown, a program drawn by a renderer, an editor being filled) takes the same pace from `createStreamPace({ onFrame })`: call `update(text, streaming)` as text arrives and draw the first `shown` characters on each frame; `wholeWords(text, shown, streaming, quiet)` cuts that at a whole word. What it draws comes into focus with the library's `blur-in`, so every answer in a project arrives the same way.

The words come in one of two ways, set once for a project with `setStreamEffect` (a part's `effect` still wins): `wave` (the default), each word coming into focus; or `ink`, the same front, but the words land in the aurora's colours, drifting from one to the next along the text (`inkFlow(i)` into `--ink-flow`, with the `ink-wave` keyframes), and dry into the text's colour. The aurora says the AI is at work; once it ends, everything is the text's own colour again. Use one effect for everything that streams in a project.

### A first load with nothing yet

`Skeleton` is a placeholder with the shape of what will come, for a first load that has no data to show: a grid of cards, a list, a profile. Size it with `class` (`h-4 w-48`), `circle` for an avatar; `SkeletonText` is `lines` of it, the last one shorter. They move only by a faint band crossing them, which stops under reduced motion.

- **When**: the first load, when there is nothing else to show. Not for a wait under about 300 ms (the placeholder would only flash), not for a refresh (keep the old content), not for an action in progress (that is a `Button loading` or a `StatusText`).
- **Never together with a loading text.** One or the other: the shape says it is loading.
- **Say it once, on the region.** Skeletons are `aria-hidden`; put `aria-busy="true"` on the region that waits and take it off when the content arrives. The content comes in with `animate-blur-in motion-reduce:animate-none`, and the region's height should match the placeholders' so nothing jumps.
- **Mirror the real layout**: the same grid, the same card, a title line and three text lines. There is no `SkeletonCard`: compose it from your own card (see the `CardGrid` story).

```vue
<div class="grid gap-4 sm:grid-cols-2" :aria-busy="loading">
  <template v-if="loading">
    <Card v-for="n in 4" :key="n" class="flex flex-col gap-4 p-5">
      <Skeleton class="h-5 w-2/5" />
      <SkeletonText :lines="3" />
    </Card>
  </template>
  <MyCard v-else v-for="item in items" :key="item.id" :item="item" />
</div>
```

## 4. Icons where they help, not everywhere

An icon earns its place when it helps find something at a glance: buttons, menu items, inputs, and the first level of a navigation. Past that it is noise: an icon or a coloured dot on every row, a badge on every card tire more than they tell.

- In a NavTree, give icons to the top-level items and groups only; subgroups and pages are text. A folded Sidebar still needs its top level's icons for its rail.
- No decorative marks (dots, badges) where they don't say something the text doesn't.
- **Lucide** (`@lucide/vue`) for general icons, **Simple Icons** (`simple-icons`) for brand and technology logos, in their own colour.
- A logo is drawn with `Logo`, given the Simple Icons entry itself (`:icon="siVuedotjs"`): the library ships no icons, so the project picks the ones it uses. A stack is a `LogoList` of `LogoListItem`s, each its logo and its name.
- Over colour (a Glow, a photo) a `LogoList` goes `bare`: a tray under each name would cut holes in it.
- Links that each have a recognisable icon (GitHub, LinkedIn, an email, a project's site and its code) are an `IconLinks` row: the icon alone at rest, opening into its label when pointed at. `ghost` drops the trays, for a row over colour or beside text. A link given `copy` copies an address instead of going anywhere.
- A person with no photo is a silhouette. Where a name beside it would be redundant (a profile, a row of who is here), `initials` on an `Avatar` or an `AvatarGroup` swaps it for the name's first letter in neutral grey; off by default.
- Pass the component, not a rendered icon: `:icon="Search"`.
- An icon alone needs a name: `aria-label` on its button, `label` on the part.

```vue
<Input :icon="Search" placeholder="Search" aria-label="Search" />
<Button variant="ghost" size="icon" aria-label="Settings"><Settings /></Button>
```

## 5. Customize from the outside in

1. **Tokens** for the whole project: `:root { --color-accent: …; --radius-md: …; }`.
2. **Component tokens** for every instance of one part: `--card-radius`, `--popover-bg`, `--sidebar-bg`…
3. **Variants and props**: `variant`, `size`, `align`…
4. **`class`** for one use, last.

Never hardcode a colour, a duration or a curve. Motion comes from the library's eases (`--ease-emphasized`, `--ease-soft`, `--ease-glide`), and a component's timing is part of its design: change the component, not one use of it.

## 6. Text that fits the motion

- Keep labels short; the library is built for another language making them longer, but not for paragraphs in a button.
- A line that doesn't fit ends in a fading edge, never an ellipsis, and a line that fits keeps every letter. Put such a line in `TruncatedText`: it fades only when its content runs past, and measures itself as it resizes or changes, row by row in a list. For one element you already own and can't wrap, `useTruncated` tells you when to add the edge. The bare `mask-fade-r` class always fades the end, so keep it for content that always overflows (an edge of something that scrolls). Text that grows into more room is `ExpandableCardText`.
- Inside anything that morphs, don't let a height depend on the width: keep such text to one line.

## 7. Accessible as you use it

- Every `DialogMorph` has a `DialogMorphTitle`.
- An icon-only `DialogMorph` (`size="icon"`) or `ConfirmButton` gets its name: an sr-only label in the trigger, or `label`.
- An icon-only `ActionButton` (`size="icon"`) takes its name from its labels, one per state (`label`, `workingLabel`, `doneLabel`, `errorLabel`): it is its name, its tooltip and what is announced, so give it all four.
- A field without a visible label gets an `aria-label`; one that needs fixing gets `invalid` and a message linked with `aria-describedby`.
- `NavTree static` is a tree to look at, as a preview inside a ChatProposal: same look, but rows are not buttons or links, take no focus and show no hover, and groups stay open. `NavTreeItem` and `NavTreeGroup` take `mark="new"` or `"moved"`: a small tinted icon after the label, read out by screen readers with the labels `markNew` and `markMoved` (set them to translate). `NavTreeItem` also takes `count`: a quiet number after the label (`9+` past nine, hidden at 0 or unset) for what is waiting there, like live notes being written; in a folded Sidebar it becomes a dot on the icon, and screen readers hear the real number after the name ("Notes, 2").
- `Status` takes `compact`: only the ring, for lists and cards where the word is noise. The label shows on hover and focus (with the `reason`, if any) and screen readers still read it.
- `NavTreeItem` also takes an `actions` slot for quiet row actions beside the link, such as a `ConfirmButton variant="ghost"`: they stay out of sight until the row is pointed at or has focus inside it, and show on touch screens.
- `NavTree` is bound to the current route with `v-model`, so the active item carries `aria-current`. A tree to pick from takes `selectable` instead of buttons dressed as links: it is announced as a tree, the chosen row selected, and moved through with the arrow keys.
- Don't take focus away from where the library puts it: into a panel as it opens, back to its trigger as it closes.

## 8. Colour: grey by default, the aurora for AI

The interface is grey. Colour means something, and there are only three kinds:

- **Outcomes**: success, warning, danger, for what went well, what needs care, what went wrong. Nothing else takes those colours.
- **The accent**, for what you can act on or where you are. A project may set it to a neutral grey; the parts still work.
- **The aurora**, the one decorative colour, and only behind AI at work: ChatMorph, AgentReplay, an Aurora behind a chat.

Around the aurora:

- **One per screen**, and never as page decoration: it says "AI works here".
- **Its colours are its own**, not the accent's, so a grey accent does not turn it grey. Change them with `--aurora-1` to `--aurora-4`, all four together, keeping them light and apart in hue.
- **Nothing on top of it but the library's glass.** No gradient, image or fill of your own behind the composer, the bubbles or the steps, and no dark fill over it: they read as holes in the colour. The glass comes with the parts (`chatGlassStyle`).
- **Text over it in `fg` and `fg-secondary` only**, never `fg-faint`, which is for placeholders. If a colour you chose makes text hard to read, it is the colour that changes, not the text.
- **No shadows of your own**, and no glass inside glass.
- **On a touch screen it holds still at rest** (a Glow too) and drifts only while its `activity` is `thinking` or `answering`. Nothing to do on your side; just don't expect the drift on a phone.

## 9. Explaining with AI parts

- **A session, not a picture.** To show how an agent works, play one back (AgentReplay) with a note for each moment, rather than drawing boxes and arrows.
- **Compare inside one figure, or one after the other**, never through a selector and never as two big interactive parts side by side, which compete for the eye: each session under its own heading. With several on screen, one plays at a time.
- **Real-looking, and said to be an example.** Sessions are scripted: keep them plausible (real file names, real commands, real output) and say they are made up.
- **Code that changes, shown changing**: CodeWalkthrough to build it step by step, CodeDiff for one edit. A CodeBlock alone for code that simply is.
- **Short notes.** A note says what to notice now, in a sentence or two; the explanation around the part carries the rest.
- **It starts where it is looked at.** What plays on its own starts once it is in full view, and a moment after, not while it only peeks in at an edge; the library's parts already do.
- **Every part to watch or play with ends in its conclusion, where it can be seen**: a session's last note stands out once it has played, and the text right after it says the conclusion again in bold. Whoever only glances at the end still leaves with the idea.
- **The text around it frames it, and does not retell it**: a sentence before says what to watch for, a sentence after says what it showed.
- **An action beside a ChatMorph's cross** (open the conversation in full) goes in its `actions` slot: an icon alone, `chatMorphActionClass` for the corner's look, in a Tooltip for its name. One or two at most; the cross stays last.
- **A second, larger size for a ChatMorph** instead of a separate full-screen page: `v-model:size="'default' | 'wide'"`. `resizable` adds the built-in expand/collapse button (labels `expand`, `collapse`); `open` with `size="wide"` opens it large straight away. Same object, same content; the wide size is a right-hand panel (right edge, full height less the margin, `--chat-morph-wide-width`, 44rem, one 40rem reading column inside) that leaves an app's sidebar uncovered; it animates between the two sizes and fills the screen on a small one.

### A change the assistant proposes

`ChatProposal` goes in `ChatMessage`'s `after` slot, under the answer, one per proposal. `ChatTool` stays for steps already taken, in `before`. It is generic: it knows nothing of your API, and you set `state` from what your request does. Credit: after Vercel AI Elements' Confirmation and the OpenAI Agents SDK's tool approvals.

- `label` (it morphs as it changes), `icon`, `args` (key → value, shown as a DescriptionList).
- `state`: `proposed`, `working`, `done`, `error`, `cancelled`.
- `destructive`: Confirm becomes a ConfirmButton (ghost, danger tone) that asks again in its own square.
- `details`: `always` (default) lists the args; `edit` keeps them hidden until Edit turns them into fields, for when the preview already says it.
- `confirmLabel`, `editLabel`, `cancelLabel`, `cancelledLabel`, `revertLabel` for the texts.
- `v-model:editing`: the args become fields in place (Input, Textarea, Switch, JSON in a Textarea for the rest). "Undo edits" reverts, Escape leaves, Enter in a one-line field confirms. Invalid JSON or a number left empty keeps Confirm off.
- `v-model:open`: the result, collapsible like ChatTool's.
- Emits `confirm(args)`, typed back and with the edited values when edited, `cancel`, and `change(args)` each time a field is edited (typed back as for confirm, and not while a field is invalid), so a preview can follow the edit.
- `preview` slot: what would change (CodeDiff, a before/after NavTree), between the line and the details, while `proposed` or `working`; it folds away once settled.
- Default slot: the result or the error (ChatToolDetail, ChatSources), shown once `done` or `error`.

Rules:

- **Every change an assistant wants to make is a proposal**, never a step already run.
- **Mark `destructive` the ones that can't be undone.**
- **Set `working` while the request runs**, and `done` or `error` after.
- **The label is a verb phrase** ("Create a note", "Move Maven"); the args are the few the person needs to judge it, with readable keys.
- **One proposal per change.**

## 10. Diagrams

Draw each idea for what it is, as a small SVG made for it, rather than feeding it to a generic diagram: a chart of how two things grow, a row of steps, the parts of a request. What makes them read at a glance:

- **Tints, not outlines.** A part is a soft tint of its colour (`color-mix(in oklab, <colour> 14%, var(--color-bg))`) with no border, corners at `--radius-md`, its label in that colour mixed with the text colour, as Timetable's blocks. Lines are only for what connects or measures.
- **Weight says what matters.** Axes and connections at 1px in `--color-border-strong`, a grid dashed and fainter (`--color-border`), and one thing, the point of the diagram, at 2.5–3px in the accent. Everything else steps back: muted, dashed or lighter. One thing leads here too.
- **Labels on the drawing**, beside what they name, at the end of a line or inside a tint; no legend to look up.
- **One colour per concept, the same on every page** that shows it (the model always one colour, the harness always another), and colour only where it means something.
- **Icons thin and small** (Lucide, 16–20px, stroke 1.5) with a short label; a process as icons joined by a plain arrow.
- **Still, unless touched.** It comes in once, as a group, when it enters the view, and then only moves when someone acts on it. A toy (something to drag, a switch) only when touching it is the point, and one per diagram.
- **Readable at its size:** drawn in a `viewBox` that scales with the column, text never below 12px on screen; where a horizontal drawing crowds a phone, a vertical version of it.
- **Said in words too:** `role="img"` with an `aria-label` that tells what it shows, or a `figure` with its caption.

Most ideas are pieces that fit together or a flow, and are composed rather than drawn: in a `Diagram`, a `DiagramGroup` lays out `DiagramArea`s (a concept holding others), `DiagramChip`s (a part) and `DiagramArrow`s in a row, a column or a grid. A row runs down on its own when it no longer fits, and its arrows turn with it; keep areas one level deep, never an area in an area. Data on axes, real values measured or compared, is a `Chart` (below). What neither can make (a curve that only shows a shape, a timeline) is an SVG with the classes above.

```vue
<Diagram label="A request goes from the browser to the controller, which answers with JSON">
  <DiagramGroup>
    <DiagramChip :icon="Globe" color="#2563eb">Browser</DiagramChip>
    <DiagramArrow label="GET" />
    <DiagramArea title="Controller" color="#7c3aed" note="Finds the method for that route.">
      <DiagramChip>@GetMapping("/products")</DiagramChip>
    </DiagramArea>
  </DiagramGroup>
</Diagram>
```

**In ink**, for someone who would rather see the composed parts drawn by hand: `ink` on a `Diagram`, or `setDiagramInk(true)` for every one (a setting that covers the whole app; the prop still wins). The parts are laid out as ever, rows running down on a phone included; then the Diagram measures them and draws over them, with Rough.js, a rough outline round each chip and area in its colour and a rough arrow from the part before each `DiagramArrow` to the part after it, along the way they run. The strokes come in one after another as a pen draws them when the figure first shows (at once with reduced motion), follow any change of size, and stay still after that. Only the lines are drawn: the words are the page's own, in the hand-written face `--font-hand`, over a lighter tint, never distorted, and nothing is hatched, which costs reading. SVG drawings, tables, steps and code stay as they are. Rough.js is loaded only once a diagram is drawn in ink. The library ships no font file: provide one for `--font-hand` (Excalidraw's Excalifont, OFL, is the one it names first), or the system's own hand stands in.

```css
@font-face {
  font-family: "Excalifont";
  src: url("./fonts/excalifont.woff2") format("woff2");
  font-display: swap;
}
```

### Charts

`Chart` draws values on real axes: a `line` for something that changes along x, `bars` to compare categories, `points` for two measures of the same things (a model's cost against its score). The data goes in as props, `series` of `{ x, y, label? }`, and each axis takes a `title`, a `unit` and a `scale` (`log` when the values span several orders of magnitude).

- **Grey until colour means something.** One series stays grey and the chart's `label` names it. Several take the palette's four hues in order, always in that order, with a legend; past four they turn grey, so fold the rest into one or draw two charts. A series that is the same concept on every page can carry its own `color`.
- **Name only the points the text talks about.** A `label` on a point is written by it when it fits and left to the tooltip when it would collide. A name on every point is noise.
- **One y axis.** Two measures with different units are two charts.
- **Say what it shows** in `label`, as a sentence with the conclusion: it is the name screen readers hear, and the caption of the table they get.
- **Picking a mark.** A click or Enter on a bar, point or x position emits `pick` with its `locator` (`bar:series:point`, `point:series:point`, `position:index`), a readable `label` and `text`, and the DOM event. Pass `picked` with one of those locators to mark it on the drawing.

```vue
<Chart
  variant="points"
  :series="[{ name: 'Models', points: [{ x: 0.4, y: 52, label: 'Flash' }, { x: 9, y: 78, label: 'Large' }] }]"
  :x="{ title: 'Cost per million tokens', unit: 'USD', scale: 'log' }"
  :y="{ title: 'Score', unit: '%' }"
  label="Score against cost: it rises with cost, then flattens past ten dollars"
/>
```

### Data without axes

When the question is simpler than a chart's axes, a part of its own answers it:

| The question | Use |
|---|---|
| Which are the most? | `RankedList`: a row per item, the fill is the measure |
| When, and where? (rows against columns) | `Heatmap`: one hue in three steps |
| How did a state go through time? | `StateStrip`: one cell per moment, with a player |
| Where on a picture? | `ImageRegions`: outlines that open into a card |
| How does a value change along x, or two measures compare? | `Chart` |

- **The caller sorts a `RankedList`.** Its rows are places: give it the items in a new order and the name and figure in each place turn into the new ones, while the fills ease to their lengths. Don't key rows by item or animate them up and down.
- **Grey until the colour means something.** `Heatmap` takes a `tone` only when the hue says what the cells are (`danger` for what was empty, `success` for what was done). The steps are one hue, never several.
- **Colour is never the only signal.** A `Heatmap` cell is read in the line under the grid, a `StateStrip` moment in the line above it, a region has its name and icon. Write those lines (`describe`, an item's `label` and `flag`).
- **On a tray, supporting text is `fg-secondary`.** `fg-muted` on the tray tone is 3.99:1 in light, under AA. A fill or a cell drawn on a tray steps further from it than the tray steps from the page; the heat steps start at 55% for that reason.
- **One thing leads.** Don't start a `StateStrip` playing next to another movement, and keep to one open card in an `ImageRegions` (it does so on its own).

### Images, figures and a mind map

- `ImageParts`: a real image with its parts listed as buttons under it (no markers placed on an unknown picture), one sentence open at a time, caption and credit below. The image loads lazily with a soft tray; pass `src`, `alt`, `parts` (`{ title, text }`), `caption`, `credit`, `creditHref` and optionally `v-model:selected`.
- `ImageCards`: a grid of real image cards (`{ image, alt, title, text, credit, href }`) with lazy images, titles, captions and credits; `columns` is 2 (default) or 3 on wide screens, one on a phone.
- `KeyFigures`: a short row of key figures (`{ value, label, note }`) in flat tonal tiles, one to three columns; no shadows or coloured side stripes.

### A map of a session

`MindMap` is the ordered map of a session: the topic in the centre, its areas around it, and each area's leaves (views seen and ghosts). `areas` holds `{ id, title, icon?, nodes }`, `nodes` hold `{ id, title, icon?, ghost?, known?, current?, summary?, trail? }`, and `relations` holds `{ from, to, label? }`. Press an area to fold or unfold it; relations stay hidden until a leaf is selected, then only that leaf's relations are drawn. Press a leaf to select it and open it from the bar (or double-click); Shift-click two leaves emits `compare([a, b])`, and ghost hover/focus emits `hover(id | null)`. Areas are split over two sides of the topic and joined to it and to their leaves by curves; relations are drawn behind the cards so they never cross text. Long names wrap, many nodes scroll inside the map (the topic stays in view), and below about 1080 px of width the map becomes a single-column tree where a related leaf names its relation instead of drawing a line. It uses flat tones only: no shadows, blur or coloured side stripes.

`SpatialMap` is the zoomable field of an exploration session: `regions` lay out on a soft tonal grid, `nodes` settle inside their region (or keep the `x`/`y` they are given), typed `edges` curve between them and the `trail` draws as a numbered path. The accent stays for the trail; edges, regions and nodes are grey, every node keeps its name visible, and unseen regions are quieter until a real node lands in them. No blurred regions or shadows: the map stays flat and readable.

- A node can carry an `offset: { x, y }` relative to its region's centre, each axis from `-1` (one edge) to `1` (the other). The map maps it into its own region box, keeps it inside the blob and nudges nodes apart if two collide. Given both `x` and `y`, those win; with neither, the layout places the node deterministically inside its region.

- Far out, only region names and dots; closer, each node's icon and name; nearer still, the `node` slot draws it as a mini card. Ghost nodes stay faint and half-made; known nodes dim; the current focus stands out.
- `focus` is the node in focus. Emits `open(id)`, `openGhost(id)` and `compare([a, b])` when two nodes are shift-clicked. Emits `hover(id | null)` when the pointer or keyboard focus enters a node and `null` when it leaves; ghosts included, touch ignored. Drag to pan, wheel or pinch to zoom, plus `+`, `-`, `0`, the arrow keys and the corner buttons. `prefers-reduced-motion` skips the camera moves.
- `TrailScrubber` replays the same `trail`: give it `titles` for tooltips and listen to `seek(index)`.

**Written elsewhere** (by a model, by a student), a drawing or a piece is shown so it can do no harm: an SVG with `DiagramImage`, as an image that runs nothing; interactive HTML with `SandboxFrame`, in a frame with no way to the page or the network, as tall as what it holds. Both take the theme's tokens and follow its changes. Never put such markup in the page itself (`v-html`).

The frame hides its outer vertical scrollbar while following the content height; scrollable areas inside the piece keep their own scrolling. If viewport-dependent content grows in a loop, the frame stops resizing and restores outer scrolling.

Listen to `@error="onPieceError"` to record compile errors, Vue runtime errors and unhandled promise failures. The event carries a message of at most 500 characters and is accepted only from this frame.

A piece in a `SandboxFrame` can be plain HTML or be made of the library's own parts:

- **Plain HTML** (`html`) for what needs no parts: a canvas, a drawing that moves, a few native fields. Plain buttons and fields already take the library's look, and it loads nothing.
- **Library parts** (`piece`) when the piece is controls and figures that should look like the page's: a `Button` that counts, a `Slider` driving a value, `DiagramChip`s that appear, a `Chart`. The piece is a Vue single-file component with a `<template>` and a plain `<script>`, and the parts are used by name, with nothing to register:

```vue
<template>
  <Button @click="count++">Ask for one</Button>
  <DiagramChip v-for="n in count" :key="n">Instance #{{ n }}</DiagramChip>
</template>

<script>
import { ref } from 'vue'

export default {
  setup() {
    const count = ref(0)
    return { count }
  },
}
</script>
```

It runs on the sandbox runtime, `dist/sandbox-runtime.js` in the package (about 220 KB gzipped: Vue with its template compiler, the parts and their CSS). The host serves that file and passes its address as `runtime`; with Vite, `import sandboxRuntime from '@joseestevez/vue-elastic-ui/sandbox-runtime.js?url'`, or copy it to `public/`. Only pages with such a piece load it, once for all of them. `bare` takes off the frame's own ground, rounded corners, padding and entrance, so the piece draws all of it (a piece or a page that wants the app's plain look leaves it off). A piece may also carry its own `<style>` and define components of its own with `defineComponent` from `vue`; the library's parts are the base, not the limit, and the tokens (`var(--color-*)`, `var(--radius-*)`) keep it in the app's look in both themes. Rules for the piece: `<script setup>` does not work (there is no compiler for it in the frame), imports come only from `vue` and `@joseestevez/vue-elastic-ui`, and the utility classes its markup can use are a small set (`flex`, `grid`, `gap-*`, `p-*`, the type sizes and colours); anything else goes in its own `<style>`. Its parts are the controls, the figures, the diagram's and the chart; navigation, overlays and chat are left out. The frame stays as closed as with plain HTML: it may load that one file and nothing else. It also allows `eval`, which Vue's compiler needs; inline code could already run anything, so the piece gains nothing by it.

## 11. Composing a page

Not a template to fill: a page is composed from what it has to say. What the best explaining pages share (Nielsen Norman's eye-tracking, Every Layout's primitives, Distill's and Tufte's figures tied to their text):

- **A figure sits by the text it explains**, right after the paragraph that calls for it; never in a region of its own further down the page. Reading and looking are one movement.
- **Aligned by default.** Text and figures in one column read and scan best. Putting figures on alternating sides slows scanning; keep it for the odd moment, and only with figures that carry information, never with decoration.
- **One width for everything.** Text, figures, code and tables share the same two edges, so there is always one line to lean on; `class="prose article"` holds an article to it. A few widths on one page read as disorder. What does not fit that width, such as a whole week's timetable or a wide diagram, gets a version of its own for it (a day at a time, a diagram drawn upright), rather than spilling past the edges. Notes go in the text, as a Callout, not in a margin.
- **No empty room.** Space separates ideas; it is never a hole left by a layout. A small figure is not put in a big column: it goes with its text. If two things side by side leave one short and one long, they go one after the other.
- **Few pages, the whole width.** When a page's navigation is a handful of tabs (Home, Outfits, Wishlist), the list takes the full width and each tab an equal share, never a small group huddled at the start of the row (`Tabs` with `class="w-full"` and `flex-1` on every trigger).
- **Side by side only when both fit and both matter at once**, as a term and its figure, or two short files; `side-by-side` stacks them on its own when there is no room, measured from the content, not from a fixed breakpoint.
- **One thing to play with per screen.** Two interactive parts next to each other split the attention.
- **A process told in steps can hold its figure** in view while the steps scroll beside it (CodeWalkthrough), when the figure changes with the steps; a figure that does not change goes with its text instead.
- **Say it, then show it.** A new idea opens with a sentence that defines it, then the figure that makes it concrete, then the detail.
- **Rhythm:** more space between ideas than inside one, so each reads as a unit without a box; after something dense, something light.
- **On a phone** it is the same column, narrower: each figure after the text that calls for it.

## 12. Going deeper without leaving the page

- **Detail opens where it is.** A term, a case, an example the reader may want: an ExpandableCard, a Collapsible, a PopoverMorph or a DialogMorph grows out of it and folds back. The reader keeps their place.
- **A new page is for a new topic**, not for more of the same one.
- **Where an idea comes from** (a book, a talk, a project) is a `Card` with `href`: the whole card is the link, with an optional `CardImage`, its `CardTitle` and a `CardDescription` line. To another site it opens in a new tab, its title carrying the outward arrow.
- **Between pages, only the content changes.** The Sidebar, the header and the search stay still; the sidebar's tab slides to the new page and the breadcrumbs morph their words. It happens at every click, so it stays light: the old content fades, the scroll goes back to the top, the new fades in, about a third of a second in all. No wave, no blur, no slides from the side. `PageTransition` round the RouterView's page does all of it.

## 13. Scrolling

- **The page scrolls, not a box inside it**, unless the box is a surface of its own (a chat, a panel). Sticky parts and TableOfContents expect the window.
- **A scrollbar is a short line** (ScrollIndicator): hidden at rest, it shows for a moment when the page opens and while you scroll. Put one in the page's layout; ChatThread brings its own.
- **Inside a box, text fades at the edges it scrolls under** and the line runs only where the text reads (`inset`), never along the box's corners.
- **A chat never follows its answer.** ChatThread brings your message to the top as it is sent (unless it already sits in the upper half of the view), keeps room below it for the answer, and holds still while the answer streams in; a button takes the reader to the end while there is more below. Nothing to wire: it tells your message by `ChatMessage role="user"`, so render each message as a ChatMessage, a wrapper round it (with its sources line, say) being fine, and add the question and its answer's place in the same update. A conversation replaced whole (restored, or a new one) shows from its end, as when the thread opens. Don't scroll the thread yourself, nor keep it pinned to the bottom.

## 14. Writing notes and guides

- **Write Markdown and render it with `Markdown`**: it gives the article its type (Prose) and turns what you write into the parts. No hand-made HTML for code, alerts or tables.
- **Render untrusted text with `html: false`**: raw HTML in the source shows as text instead of becoming elements, so a model's answer or a student's note cannot inject markup. Leave `html` at its default only for content you trust.
- Code in fences with its file: ` ```js title="server.js" `. A change as a ` ```diff ` fence. A step-by-step build as a ` ```walkthrough ` fence, a session as ` ```agent-replay `.
- Asides as GitHub's alerts (`> [!TIP]`), one kind for each thing: note, tip, important, warning, caution. Not two in a row.
- An arrow in a sentence (`A → B`) is written as the character →: `Markdown` draws it as the library's arrow icon (`inline-arrow`), so it matches the icons. An editor that shows the same text puts `inline-arrow` on it with a decoration.
- Headings at two levels (`##`, `###`) under the page's title, which is the only `#`; `headingsOf(source)` gives them to a TableOfContents.

## 15. Finding your way

- **The Sidebar holds the sections**, a handful, without folding groups. The section of the page you are on is the active one.
- **A page in a sequence** (a guide, a course) ends with a `PageNav`: a `PageNavLink` for the page before (`direction="previous"`) and one for the page after (`direction="next"`, with a `description` saying what it covers). On the first page there is only a next, on the last only a previous; each keeps its side. It is not `Pagination`, which is for the pages of one list.
- **Breadcrumbs hold the rest**: the path to the page, and its siblings behind each chevron.
- **TableOfContents** for the headings of a long page. Three levels in three places, each short.
- **The page's bar is `SidebarLayoutHeader`**, first in the page's column: breadcrumbs on the left, search and theme on the right. It stays at the top, brings the sidebar's toggle on a phone, and tells TableOfContents and headings its height, so no offset is set by hand. A focus mode that hides the chrome (`bare`) folds it away; with `keep-room` it only fades, so the page doesn't move, and while folded it scrolls with the page rather than staying as an invisible sticky band.
- **A page without a sidebar that wants a quiet bar** takes `StickyHeader`: held at the top over a blur of the page's colour, a hairline under it once scrolled, nothing moving to make room. The logo goes in `logo`, the links in the default slot as ghost small `Button`s, the rest in `actions`; below `md` the links fold away. A page that opens on colour (an Aurora, a photo) gives it `clear` and pulls that first block up under it (`-mt-14`): the bar has no veil and no blur at the top, so the colour runs up behind it untouched, and takes it as the page moves.
- **A page without a sidebar** (a landing, a portfolio) takes `MorphHeader`: a bar across the top that turns into a pill once the page scrolls. Its `menu` says where the links go:
  - `responsive`, the default: inline while they fit, in the bar and in the pill; behind the menu button when they don't.
  - `scrolled`: inline at the top of the page, while the reader is deciding where to go; once scrolled, the pill holds only the logo and the menu button, so it takes as little room as it can while they read. The links fade before the pill folds, so keep the threshold low (`:scroll-threshold="8"`) for it to answer the first scroll.
  - `always`: only the logo and the menu button, at every width, for a site with many sections.
  - `nav-align="center"` puts the inline links in the middle of the bar, the logo on the left and the actions on the right, instead of beside the actions. The pill and the panel do not change. A centred nav needs the same room on both sides, so it folds into the menu a little sooner.

## 16. Setting up a project

- **Installing before npm.** Pack the library (`npm pack` in its folder) and install the `.tgz` from the project (`vendor/elastic-ui-x.y.z.tgz`). Installing the folder itself writes a path from your disk into `package.json` and links the library's own `node_modules`, with its own Vue.
- **CSS.** `@import "tailwindcss";`, then `@import "elastic-ui/tokens.css";` and `@source` pointing at the library's `dist`: it ships no compiled CSS, your Tailwind builds its classes.
- **Your language.** Set the library's own texts once, `app.use(ElasticUi, { labels: { copy: 'Copiar', onThisPage: 'En esta página', … } })`; a prop on a part still wins. To switch language without remounting, pass a `reactive()` object and update it in place: parts read their texts as they render.
- **Animations on or off.** By default the library follows the system's reduced-motion setting. `setMotionPreference('full')` always animates and `setMotionPreference('none')` never does, whatever the system says: for a settings switch. It covers the JS animations, motion-v's `MotionConfig` in the parts, tokens.css and the `motion-reduce:` variant.
- **A router.** Links take `to` and render your RouterLink (`as` for another, such as NuxtLink), so navigating never reloads the page: `NavTreeItem`, `NavTreeGroup` (a section with its own page) and `Button`.
- **A forced theme without a flash.** ThemeToggle keeps the choice in `localStorage` under `elastic-ui.theme`. Read it before the page paints, in the `<head>`:

```html
<script>
  try {
    const theme = localStorage.getItem('elastic-ui.theme')
    if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme
  } catch {}
</script>
```

- **What scrolls.** Sticky parts and TableOfContents follow the window by default. If your layout scrolls a `<main>` instead, pass it to TableOfContents as `scroller`, or let the window scroll.



### Native text selection and virtual popovers

`SelectionMenu native` keeps the exact browser selection, without snapping, replacing the
highlight, or clearing its Range. Its `select` event receives `(text, range)`, with a cloned
DOM Range. Use icon-only `SelectionMenuItem`s with `aria-label` and `title` for a short action
bar; there is no separator by default. Put `@mousedown.prevent` on actions that must preserve
the native selection while pressed. Ordinary selection copying remains available.

`PopoverAnchor :reference="range"` anchors a Popover to a DOM Range or another virtual
reference with `getBoundingClientRect()`. This is useful when acting on a selection rather
than on a trigger button. Add `morph` on `PopoverContent` when the panel grows between states
(such as expanding a brief glance into a wider view) so width and height animate smoothly
without reflowing text mid-transition. The app owns the selected content and requests; Popover
owns placement, collision handling, Escape and the floating surface.
