## Development

There is **no build step and no dependencies** -- edit the source and reload.

1. Edit `src/content.js` (or `manifest.json`).
2. Go to `chrome://extensions` and click the **reload** icon on the Slash to Search card.
3. Reload the tab you are testing (content scripts inject on page load, so an already-open tab won't pick up the new code until refreshed).

Tips:
- The content script logs nothing by default. When debugging, add `console.log` in `content.js`, reload the extension and the page, then read the page's DevTools console (content-script logs appear in the page console, not the service-worker console).
- Because the whole extension is one `keydown` handler, the fastest iteration loop is to paste the logic straight into a page's DevTools console and press `/`.

## Testing

No test runner. The extension is validated by running the real content script against live sites with the Chrome DevTools MCP. Files:

- `test/sites.json` -- the sites to check and the expected behavior for each:
  - `fallback` -- our code focuses the search field.
  - `defer` -- the site binds `/` itself; we stand down.
  - `noop` -- no usable search field in the initial DOM (search is an overlay/modal/separate page); `/` is left untouched.
- `test/harness.js` -- helper functions to inject and assert on the active element, with the full procedure documented at the top of the file.

### Procedure (per site)

1. Navigate to the site.
2. Inject the logic from `src/content.js` (or rely on the loaded unpacked extension).
3. Move focus to the page body, then press `/`.
4. Read `document.activeElement` and compare against the site's `expects` value.

### Isolated world vs. main world

Content scripts run in an **isolated world**; MCP `evaluate_script` runs in the page's **main world**. They share the same DOM and event objects, so injecting the script's logic via `evaluate_script` reproduces real behavior -- including the `defaultPrevented` defer path. For an end-to-end check of the packaged extension, install it unpacked (above) and press `/` manually on a `defer` site (GitHub) and a `fallback` site (Wikipedia).
