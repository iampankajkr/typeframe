# Typeframe

Typeframe is a browser-based typography workbench. Try free fonts in website and dashboard previews, compare pairings, and export the CSS and font files for your own project.

[Try the live demo](https://typeframe-fonts.vercel.app/)

![Typeframe's font settings beside a website preview using Newsreader and DM Sans](docs/images/typeframe-workbench.png)

## Try a pairing

1. Open a Website or Dashboard pairing and change the heading or body font. On a phone, open **Settings** first.
2. Use **Compare** to see your changes against a curated preset. **Shuffle** suggests another pairing, and **Undo** restores the previous one.
3. Use **Save pairing** to keep your selection in this browser, or **Export** to download CSS and a ZIP with the fonts and their licenses.

## What it does

- Browse 12 curated Website and Dashboard pairings using 22 self-hosted font families.
- Replace heading or body fonts, pin roles, Shuffle within a goal and Undo changes.
- Edit copy, language coverage, sizes, line height, density and the Numbers font.
- Save named custom pairings locally; compare exact presets with a draft or saved pairing.
- Switch between neutral light and charcoal dark themes, with system preference initially respected.
- Export the current typography as CSS, deterministic implementation instructions and a ZIP of actual fonts with license notices. Specimen layouts are not exported.

Sample prices and dashboard figures are illustrative static data.

## Run locally

Use Node.js 20 or newer, npm, and Python 3. The app has zero npm dependencies and needs no account or API keys.

```sh
git clone https://github.com/iampankajkr/typeframe.git
cd typeframe
npm ci
npm test
npm run build
python3 -m http.server 4173 --directory dist
```

Open [localhost:4173](http://localhost:4173). The build outputs a self-contained static site in `dist/`, including the font files and licenses. Serve it over HTTP so the browser can load ES modules and fonts.

## Two technical decisions

1. **Wait for the fonts a preview actually uses.** The app self-hosts the faces and loads the ones needed by the active preview, reusing in-flight and completed requests. Rendering waits for the required faces so a fallback font cannot distort the comparison. The trade-off is a short wait on a cold load. After five seconds the app offers a retry so the controls stay useful. [Font loader](src/font-loading.js)
2. **Keep saved pairings local and serialize writes across tabs.** Local storage makes saving immediate and avoids accounts or a database. The Web Locks API serializes writes, and record revisions catch stale edits so another tab's changes are preserved. Browsers without write coordination can still keep session copies. The trade-off is that saves are scoped to one browser and origin. [Pairing storage](src/pairing-storage.js)

## Architecture

The application uses browser JavaScript modules and HTML/CSS, without a framework or backend.

| Module | Responsibility |
| --- | --- |
| `src/engine.js` | Validated typography configurations, matching, weight selection and exports |
| `src/pairings.js`, `pairing-storage.js` | Named record identity, legacy migration, guarded local persistence |
| `src/workbench.js` | Isolated drafts, pins, Shuffle, Undo and comparison state |
| `src/app.js` | Gallery/editor controls, preview readiness and downloads |
| `src/font-loading.js` | Required-face loading, reuse, bounded wait and retry |
| `src/theme.js` | Early system/persisted theme selection, independent of pairing data |
| `src/previews.js` | Escaped marketing and trading specimen content |
| `src/zip.js` | Dependency-free export ZIP assembly |
| `src/catalog.json`, `docs/font-evidence.json` | Font catalog and pinned provenance |

## Persistence and limits

Presets remain immutable. Editing produces a separate draft. Browsing collections retains unsaved drafts in memory until reload; named saves use browser-local storage. Save changes updates a specific record, while Save as new creates a separately named record. There is no fixed eviction limit in the app, but browser storage capacity still applies.

Native Web Locks serialize durable writes across tabs. Unrelated records merge; stale edits/deletions report a conflict and retain the draft. Unavailable/full storage or missing write coordination uses session copies with a warning. Legacy favourites migrate without deleting their original stored bytes.

Saved pairings and theme preferences belong to the current browser and origin. A new hosting domain starts with separate local data; there is no automatic cross-domain transfer or cloud sync. Keep any existing origin available while retaining work there.

English, French and Spanish character coverage is verified. UI labels remain English, other scripts are not promised, and missing currency symbols may use a system fallback. Font failures keep controls usable and offer Retry. No originality or designer-approval claim is made for curated combinations.

## Checks

`npm test` covers matching, font readiness and retries, saved pairing conflicts, theme state, exports, and build integrity. The [test workflow](.github/workflows/ci.yml) runs the tests and build on pull requests and on `main`.

The optional `scripts/qa-*.mjs` checks simulate browser behavior with jsdom. On macOS or Linux, install it separately with `npm install --prefix /tmp/typeframe-qa jsdom@29.1.1` using Node.js 24, then run a check such as `node scripts/qa-gallery.mjs`.

## Deploy your own

Import the repository into [Vercel](https://vercel.com/new). `vercel.json` sets the build command and output folder, and no environment variables are needed. Any other static host can serve `dist/` after `npm run build`.

## Contributing

Bug reports, ideas and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Font provenance and licenses

Application source is [MIT licensed](LICENSE). Font assets are excluded from that license and retain 22 original [SIL OFL-1.1 notices](public/licenses/).

The font source is pinned to Google Fonts commit `bd8f81ddb5c74d5c8897b36ad88b440266245103`. Each family records its source/license links, original TTF hashes and packaged WOFF2 hashes in `docs/font-evidence.json`. The 27 packaged faces retain original metadata and full character maps. WOFF2 conversion did not subset or redesign the fonts. Preserve the font notices and metadata when redistributing.

`docs/numeric-shaping-evidence.json` records digit shaping at weight bounds and 500. Equal-width defaults or actual tabular figures qualify; proportional-only families are not described as tabular. Font evidence regeneration uses development-only `fonttools`, `brotli` and `uharfbuzz`; upstream refreshes require review before replacing the pinned assets.

## AI assistance

Development used substantial assistance from OpenAI Codex/ChatGPT for implementation, testing, debugging, interface iteration and documentation. Pankaj directed product requirements and visual feedback. The running application uses local deterministic logic and makes no AI API calls.
