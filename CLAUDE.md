# Slash to Search

A Chrome extension (Manifest V3) that focuses a page's search field when the user presses `/`, the way GitHub and Reddit do natively — but on every site.

## Architecture

Deliberately tiny. There is **no build step and no dependencies** — the source ships as-is.

- `manifest.json` — MV3. Declares one content script (`src/content.js`) matching `<all_urls>`, injected at `document_idle`, `all_frames: false`. No permissions and no `chrome.*` APIs are used; it is pure DOM.
- `src/content.js` — the entire extension, one IIFE that adds a single `keydown` listener on `document`.
- `test/` — a lightweight harness for driving the real content script against live sites via the Chrome DevTools MCP. Not shipped in the extension.

### Content script behavior (`src/content.js`)

On each `/` keydown, in order:

1. Ignore if a modifier is held (`ctrl`/`meta`/`alt`) or mid-IME composition (`isComposing`).
2. Ignore if focus is already in an editable target (input/textarea/select/contenteditable).
3. **Defer to the site:** if `event.defaultPrevented` is already true, a site handler claimed `/` first (GitHub, npm, MDN) — do nothing.
4. `findSearchField()` picks the first *usable* match from a prioritized selector list covering both `input` and `textarea` search fields.
5. **Non-destructive:** focus the field, and only call `preventDefault()` if focus actually landed (`document.activeElement === field`). If no field is found or focus fails, `/` is left to type through.

`isUsable()` rejects: disabled/readonly, non-text input types (submit/button/image/etc.), anything inside an `[inert]` ancestor (unopened search modals), zero-size elements, and `display:none`/`visibility:hidden`.

### Why these guards exist (learned from live testing)

- **`[inert]` check** — CNN keeps its search fields in an inert modal container; without this we swallowed `/` and focused nothing.
- **`textarea` selectors** — Google and Bing use a `<textarea>` for the search box.
- **Non-text input exclusion** — Google's "Google Search" submit button has `aria-label="Google Search"`, which the aria-label selector would otherwise match, focusing a button.
- **Focus-verify before `preventDefault()`** — defense-in-depth so `/` is never consumed unless a field truly received focus.

## Known limitations

- Search inputs inside a closed/isolated shadow DOM are not found (e.g. Reddit's real search web component). Shadow-piercing was intentionally left out to keep the code simple.
- `all_frames: false`, so search boxes inside iframes are not matched.

## Testing

No test runner. The extension is validated by running the real content script against live sites with the Chrome DevTools MCP — see `README.md` and the header of `test/harness.js` for the procedure, and `test/sites.json` for the site matrix and expected outcomes (`fallback` / `defer` / `noop`).

Note: content scripts run in an **isolated world**; MCP `evaluate_script` runs in the page's **main world**. The two share the same DOM and event objects, so injecting the script's logic via `evaluate_script` faithfully reproduces behavior — including the `defaultPrevented` defer path. For a true packaged-extension check, load it unpacked (see README) and press `/` manually.

## Conventions

- Vanilla JS, no framework, no bundler. Match the existing style in `content.js`.
- Keep the extension dependency-free and permission-free unless a feature genuinely requires otherwise.
