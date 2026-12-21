# Music stand: notes for Claude Code

A phone-first sheet music reader for playing gigs. It is an offline web app (PWA) served by GitHub Pages at https://cordedhorizon.github.io/music-stand/ and added to an iPhone home screen. The owner is a trumpet player who reads from a phone on the stand, with no stylus.

## Rules for this repo

- **No music in the repo.** It is public. PDFs are added on the phone and stay on the device. Never commit PDFs, page renders or screenshots of real parts.
- **Ask before changing behaviour the owner didn't ask for.** The owner gives feedback in numbered rounds after trying it on the phone. Make what was asked, keep everything else as it is.
- Pushing to `main` deploys to the live app (Pages builds in about a minute). For anything risky, push a test copy to `beta/` first (see Testing), let the owner try it, then fold it into the root and delete `beta/`.
- **Bump `APP_VERSION` (by 1) and `APP_DATE` near the top of the script in `index.html` on every push to `main`.** The owner reads it at the bottom of the Settings tab to tell that an update reached the phone.
- Plain, short wording in the UI. Setting names describe what happens to the music, not the mechanics.

## Files

- `index.html`: the whole app (HTML, CSS and one `<script type="module">`), about 1000 lines.
- `sw.js`: service worker. Cache name `music-stand-v2`. Opening the app is network first (so `index.html` updates on next open with signal), but after 3 seconds on a weak signal the saved copy opens and the new one is saved for next time; everything else is cache first. Bump the cache name only when `lib/`, icons or the manifest change.
- `lib/pdf.min.js`, `lib/pdf.worker.min.js`: pdf.js 4.10.38 legacy build, loaded with `import()`.
- `manifest.webmanifest`, `icon-*.png`, `.nojekyll`.

## Data (all on the device)

- `localStorage["musicstand.v1"]` holds `st`:
  - `st.lib`: songs. Each song has `id, group, order, title, parts:[{id, name, src, from, to}]`. A part is a page range of a stored PDF.
  - `st.sets`: set lists. `entries:[{s: songId, off: bool, offParts: [partId]}]`, reorderable, songs and parts can be hidden.
  - `st.marks[partKey]`: per part `notes` (typed, coloured, draggable text boxes), `jumps` (repeat, D.S., D.C., coda links), and `pv` (next-page preview lines per page number; missing or 0 means off).
  - `st.prefs`: `ink` (music shade slider), `bg` (background slider), `turn` ('page' or 'half'), `notes` (show notes), `zoom` (per orientation and per part), `part` (last part picked per song), `nav` ('swipe' default, 'tap', 'both'), `trim` (Fill: cut margins and footer), `menuTap` ('double' default or 'single').
- IndexedDB `musicstand`, store `files`: PDF bytes keyed by hash.
- Backup button exports and imports all of this as JSON.
- Adding a PDF splits it by its bookmarks (`splitByOutline`) into songs and parts. Several parts of one song are grouped with part tabs.

## Reader (play screen)

- DOM: `#reader` > `#sc` (scroller) > `#strip` > `#pg` (`#pgc` canvas, `#ov` overlay for notes and jumps). `#prev` is the next-page preview band. `#tbar` and `#bbar` are the small pill-shaped top and bottom bars. `#tz` is the faint tap-zone shading. `#bhint` is the "Double tap the music to show or hide the menu" hint. `#sheet` and `#veil` are the bottom sheets (swipe down to close).
- State object `R` (song, part, set queue, pages, current page, zoom, mode).
- One page shown at a time. Pinch zoom stops where the fingers lift (no settle). Two-finger double tap or the Reset zoom button goes back to default zoom.
- Turns: swipe by default; tap zones at the screen edges (`TZ=.18`); Bluetooth pedals send arrow or page keys. When zoomed past the screen, a turn scrolls down the same page first (full or half screen, the "Scrolling through a zoomed-in page" setting).
- Menu: `.chromeoff` on `#reader` hides the bars. Double tap (or single tap, per setting) toggles it. Taps on the edge zones never toggle it. Turns (page, half page, next song) leave the menu as it was, hidden or shown.
- `analyzePixels` finds staves (runs of 4 to 5 evenly spaced staff lines) and margins. It feeds Fill cropping and the preview cut, which ends in the blank space below a staff so the next line's markings aren't included.
- Screen wake lock while reading.

## Waiting for the owner's go-ahead

- The owner said the preview lines are good for now.

## Not yet checked on a real phone

Pinch zoom, two-finger reset, swipe down to close sheets, and hold-to-drag in the set list editor were only checked in desktop and jsdom tests. Real iPhone behaviour may differ.

## Testing

- Syntax: pull the module script out of `index.html` into a `.mjs` file and run `node --check`.
- jsdom: load `index.html` with the module tag swapped for a plain script, `runScripts: 'dangerously'`, stub `IntersectionObserver` and `scrollTo`, then restore a backup JSON (fake songs pointing at page ranges) to drive the set list editor, drag, settings and sheets. jsdom has no layout, so stub `getBoundingClientRect` and `offsetHeight` on rows.
- Staff finding: render pages with pdf.js in Node plus `@napi-rs/canvas` and run `analyzePixels` on the pixels. Use the owner's PDFs only locally, never in the repo.
- Browser: a phone-sized window (about 500 x 860) on a `beta/` copy. The `beta/` copy is `index.html`, `lib/`, the manifest and its own `sw.js` with its own cache name (`music-stand-beta-v1`), so it opens with no signal and never touches the live app's cache. Each service worker deletes only its own old caches. Add only `beta/` when committing a test copy.

## History

- Round 1: one page at a time, no snap after pinch, two-finger reset, swipe/tap/both setting, Settings tab, Fill button, next-page preview, smaller bars, set list reordering fixed.
- Round 2: zoom stays where fingers lift, Reset zoom button, swipe default, edge tap zones with faint arrows, preview cut by lines of music, matching top bar, lift-and-slide reordering, one-finger double tap for the menu.
- Round 3: per-page preview from the Preview button, better staff finding, menu double or single tap setting with hint, hold to lift rows, parts under song titles in the editor, swipe-down sheets.
- Round 4: page, half-page and song turns no longer hide the menu. Version and update date at the bottom of the Settings tab (version 4).
