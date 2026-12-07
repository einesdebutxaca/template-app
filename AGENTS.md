# This tool is an app

Start with https://einesdebutxaca.cat/agents.md (if you only get a summary of it, read
https://raw.githubusercontent.com/einesdebutxaca/website/main/agents.md): what an eina de butxaca is,
its files and rules, the tool API, and how to check and publish it. This
file says how this kind of tool is built.

Lists, trackers and everyday tools with a top navbar, built for a phone
screen first.

## How it is built

- **Framework7** (core, no framework on top) gives the look. It is loaded as
  the global `Framework7` from `lib/framework7-bundle.min.js`, with
  `lib/framework7-bundle.min.css`. See "The look" below.
- **Signalium** (`lib/signalium.js`) holds state: `signal(value)` for something
  that changes, `reactive(() => …)` for what is worked out from signals, and
  `watcher(() => …)` with `addListener` to redraw when the result changes.
- `lib/logs.js` exports `ops(topicId)`: a reactive function returning every
  operation of a topic, from all authors, in an order that is the same on every
  device. `logs(topicId)` gives the same data as one log per author. Derive what
  the screen shows from them with `reactive`; never keep a second copy.
- `lib/sandbox.js` must load before Framework7. Leave it as it is.
- Never edit the files in `lib/` other than adding your own.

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
- `style.css` is only for what Framework7 has no component for, such as the
  board of a game or a chart, and for small layout touches (a gap, a width).
  If it grows past a few rules, look for the component you missed.

## Shape of `app.js`

1. Start Framework7.
2. Get the shared topic with `topic('items')`.
3. `ops(topic)` → `reactive` state → a function that redraws the list.
4. Event handlers call `createOperation` and nothing else: the screen changes
   when the new operation comes back through the log.

Build DOM nodes with `document.createElement` and `textContent`, never by
joining strings into `innerHTML`: what people type must not become markup.
