# Typeframe design specification

A free browser-only typography workbench for beginners and frontend builders. No runtime AI, backend, paid APIs, billing or application account. Source remains portable for static hosting.

## Direction and navigation

Neutral soft-white and charcoal themes with grey selection and focus states. An accessible Dark mode toggle initially follows system preference and remembers explicit choice. Theme is independent of typography records and exports. Source Sans 3 controls and an Instrument Serif wordmark stay independent of selected specimen fonts. Website and Dashboard collections each show six generous actual-font cards. My pairings contains named custom records. Selecting a card opens its exact immutable Headings, Body and Numbers configuration in a clean editor.

Clickable Heading and Body names offer searchable live replacement and optional pins. Advanced starts closed and contains Numbers, sizes, spacing, copy and language. Desktop/Mobile changes canvas width; the displayed width is actual. Font previews wait for their required faces behind stable placeholders. Loading is bounded; failures keep controls readable and show an unavailable state with Retry. Use explicit accessible labels, 44px targets, visible focus, reduced motion and responsive layouts without root overflow at 320px.

## Editing, Shuffle and saved identity

Browsing collections retains unsaved drafts in the current tab until reload. Named saves retain full configuration locally. Save changes targets one record; Save as new creates another uniquely named record. Legacy favourites migrate without deleting their original bytes. Cross-tab transactions merge unrelated records and reject stale same-record changes while keeping the draft. Unavailable storage or write coordination is explicitly session-only.

Shuffle uses the selected goal's curated pool, respects heading/body pins and always retains Numbers and specimen settings. It skips current and visited effective pairs, exposes finite exhaustion with Start again and offers recovery when pins prevent alternatives. Undo restores the complete previous draft.

## Comparison and specimens

Independent Preset and My pairing pickers select exact configurations. Both show the same content, language, specimen and canvas width while displaying their actual families and sizes. Comparison never applies either side or changes exported configuration. Equal responsive desktop canvases fill expanded comparison; narrow screens use labeled A/B. Close/Escape restores editor configuration, pins, scroll and opener focus.

Marketing includes hero, features, pricing and prose. Dashboard includes portfolio value, watchlist, prices, P&L and long labels. Both include ₹1,11,111.00, −0.08%, 0/O and 1/l/I. Prices are illustrative static data.

## Font integrity and exports

The catalog contains 22 self-hosted OFL families and 12 curated systems. Retain original notices, upstream source links and machine-readable provenance. English, French and Spanish require verified character coverage; other scripts are not promised. Equal-width digit claims require verified metrics or tabular features. Load visible card samples and active/compared roles on demand, with honest fallback status.

CSS tokens and @font-face rules use packaged fonts, correct role weights/features, sizes, line height and fallback stacks. The kit includes local WOFF2 files, CSS, license notices and deterministic implementation instructions. It exports typography rather than specimen layout. No designer approval or intrinsic originality claims.

## Architecture and validation

Dependency-free ES modules. The catalog provides font evidence; engine.js validates configuration and exports; pairings.js and pairing-storage.js own named records and persistence; workbench.js owns isolated draft, Shuffle and comparison state; app.js owns DOM interactions; previews.js escapes sample copy. Static builds copy source/public assets and the MIT notice to dist.

Automated checks cover identity, migration, conflicts, language, pins, Shuffle, comparison restoration, exports and malformed storage. DOM checks cover actual controls and feedback. Rendering, reflow, keyboard focus and touch geometry require independent browser verification at desktop and mobile sizes.
