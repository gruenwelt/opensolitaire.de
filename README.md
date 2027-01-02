# Open Solitaire

[Play online](https://opensolitaire.de/play/) or visit the [project site](https://opensolitaire.de/). GitHub Pages serves the root of `main` directly. This is a static site with no build step.

The first navigation link opens the browser game in the selected language. Tap a card for an automatic move or drag a card or run to a legal destination. Tab and Enter activate controls. D draws, H highlights a move and U undoes it. Settings includes winnable deals, left-handed layout, dark mode and eight card backs.

The win screen shows time and steps separately. Each earns a trophy for a new lifetime best or a new best for the local day. Lifetime takes priority and ties with today's best don't earn a trophy. Only previous wins count.

Card, draw, foundation and victory sounds are synthesized in the browser. **Settings → Sounds** is on by default and remembers your choice.

The game stores the latest deal, recent undo history, settings, illustration order and scores in this browser’s local storage. Browser play is independent of the [native app](https://github.com/gruenwelt/open-solitaire) and its optional iCloud sync. The illustrations are WebP versions of the app’s twenty start images.

Run a local server with `python3 -m http.server 8000` and open `http://localhost:8000/`. Run `node --test tests/*.mjs` with Node 24 to check the engine and replay winnable deals.

## Browser assets and controls

Each launch selects one illustration. The browser requests one of two WebP sizes, 528 or 704 pixels, based on the displayed width and pixel density. The original PNGs remain in the native project. The homepage defers the dark Duo screens until the visitor chooses dark mode.

On desktop and in mobile landscape, the timer and controls sit opposite the stock. Mobile landscape follows the app's spacing between the timer and the column of icons. In portrait the toolbar runs above the cards, with New above the stock and the timer at the other end. Left-handed mode mirrors both layouts. Hover over an icon or focus it with the keyboard to see its label.

Mobile controls use the default sizes from the app's `GameView.swift`, with one CSS pixel per app point. New uses the icon version in both orientations. As in the app, portrait toolbars narrower than 286 pixels omit Stats. Very short landscape windows reduce spacing first to keep the controls within reach.

Mobile card geometry follows the app's `BoardLayout.swift`. The browser uses the available viewport and safe-area insets, with the display aspect ratio used to identify foldable screens. The board reserves seven extra face-up steps before shrinking. The reference values in `tests/mobile-layout.test.mjs` come from the Swift implementation.
