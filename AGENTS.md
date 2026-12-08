# This tool is an app

Start with https://einesdebutxaca.cat/agents.md (if you only get a summary of it, read
https://raw.githubusercontent.com/einesdebutxaca/website/main/agents.md): what an eina de butxaca is,
its files and rules, the tool API, and how to check and publish it. This
file says how this kind of tool is built.

Lists, trackers and everyday tools with a top navbar, built for a phone
screen first.

## This tool

Rewrite this section for the tool you make, and keep it true: it is what the
next agent reads to change the tool without breaking its data.

A shared list. One public topic, `topic('items')`:

- `add-item` `{ text }`: anyone adds an item.
- `edit-item` `{ item, text }`: `item` is the hash of the `add-item`. Only
  its author may.
- `remove-item` `{ item }`: only the item's author may.
- `check-item` `{ item, done }`: anyone ticks an item or unticks it; the
  latest one counts.
- `set-name` `{ name }`: the name others see next to what you add; your
  latest one counts.

## How it is built

- **Framework7** (core, no framework on top) gives the look. It is loaded as
  the global `Framework7` from `lib/framework7-bundle.min.js`, with
  `lib/framework7-bundle.min.css`. See "The look" below.
- **Signalium** (`lib/signalium.js`) holds state: `signal(value)` for
  something that changes, such as the open tab, and `reactive(() => …)` for
  what is worked out from signals.
- `lib/logs.js` exports `ops(topicId)`: a reactive function returning every
  operation of a topic, from all authors, in an order that is the same on
  every device, built on the tool API's `subscribeLogs`. `logs(topicId)`
  gives the same data as one log per author. Derive what the screen shows
  from them; never keep a second copy.
- `lib/ui.js`: `el(tag, className, ...children)` builds DOM nodes (strings
  become text, never markup), and
  `drawWhenChanged(compute, draw)` calls `draw` now and whenever `compute`'s
  result changes.
- `lib/sandbox.js` must load before Framework7: tools run in a sandbox where
  reading `navigator.serviceWorker` throws, and Framework7 reads it as it
  starts. Leave it as it is.
- **No `alert()`, `prompt()` or `confirm()`.** In that sandbox they do
  nothing: ask with `app.dialog`.
- Never edit the files in `lib/` other than adding your own.

## Shape of `app.js`

1. Start Framework7, and get `me()` and the topic with `topic('items')`.
2. `ops(topic)` → `reactive` state: one pass over the operations, in order,
   building a map by hash. An `add-*` puts an entry in; the operations about
   it (`edit-*`, `remove-*`, …) find it by the hash in their payload and change
   it. Ignore those whose entry is missing: it was removed.
3. `drawWhenChanged` redraws the list from that state.
4. Event handlers call `write`, which calls `createOperation` and shows a
   toast if it fails, and nothing else: the screen changes when the new
   operation comes back through the log.

Patterns this template shows, to reuse:

- **Only the author may change something**: the rule looks the item up and
  compares authors (`topics/items/ops/edit-item/validate.js`). Put such
  checks in the rules, never only in `app.js`: anyone can write to a public
  topic, and only the rules hold for everyone.
- **Names**: the app keeps none. A `set-name` operation, a `reactive` map of
  the latest name per author, and "tu" for whoever `me()` is.
- **Adding and editing in one popup**, opened from the `+` button or from a
  row's swipeout, which only the author's rows have.
- **Inputs stay out of what redraws**: redrawing replaces the list's nodes,
  so an input inside it would lose what is being typed. Keep forms in
  popups, sheets or dialogs.
- **A rule checks what it refers to**: `item` in `check-item`, `edit-item`
  and `remove-item` holds the hash of an `add-item`, so each rule looks it up
  with `ctx.get` and refuses when it is missing or of another type. The
  check tries every rule with references to the wrong type and to nothing.
- **`scenarios.json`** says what this tool means each rule to do: steps it
  must accept and steps it must refuse (such as someone else editing your
  item). The app plays them before installing the tool, and refuses it if
  one goes the other way. Add steps for every operation type you add.

## The look: Framework7 for everything

The tool must look and behave like a native app: Material on Android, iOS on
an iPhone, light or dark as the phone is. Framework7 does all of that on its
own (`theme: 'auto'`, `darkMode: 'auto'`) as long as the screen is made only
of its components. So:

- **Build every part of the screen from Framework7 components**, with their
  documented HTML structure and classes: `navbar`, `toolbar`/`tabbar`, `list`
  (with `item-content`, `item-media`, `item-after`, swipeouts, sortable),
  `card`, `block`, `button`, `segmented`, `chip`, `badge`, `fab`, `searchbar`,
  form inputs (`item-input`, `checkbox`, `radio`, `toggle`, `stepper`,
  `range`), `progressbar`, `skeleton` for loading. Overlays through the JS
  API: `app.dialog`, `app.actions`, `app.sheet`, `app.popup`, `app.toast`,
  `app.popover`. Docs: https://framework7.io/docs/ (version 9).
- **Do not make your own boxes, buttons, cards, lists or controls**, and do
  not restyle Framework7's: no custom colors, borders, shadows, radii, fonts
  or spacing on its components.
- Colors come from Framework7's CSS variables (`--f7-theme-color`,
  `--f7-text-color`, …), never written by hand, so dark mode keeps working. To
  give the tool its own accent, pass `colors: { primary: '#…' }` to
  `new Framework7` and nothing else.
- Icons: Framework7's icon fonts are in `lib/` and loaded, so write icons as
  Framework7's docs do, one per theme:
  `<i class="icon f7-icons if-not-md">xmark</i><i class="icon material-icons md-only">close</i>`.
  The text inside is the icon's name in that font, in English: never a word
  for people such as "tancar", which shows as text. Names are listed at
  https://framework7.io/icons/ (f7-icons) and https://fonts.google.com/icons
  (material-icons). A button with only an icon needs an `aria-label`.
  In a `fab`, Framework7 takes a second `<i>` for its open state and hides
  it, so wrap each theme's icon in its own span:
  `<span class="if-not-md"><i class="icon f7-icons">plus</i></span><span class="md-only"><i class="icon material-icons">add</i></span>`.
- `style.css` is only for what Framework7 has no component for, such as the
  board of a game or a chart, and for small layout touches (a gap, a width).
  If it grows past a few rules, look for the component you missed.
