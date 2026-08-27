# Slash to Search

A Chrome extension (Manifest V3) that focuses a page's search field when you press `/`, the way GitHub and npm do -- but on every site.

## How it works

A content script listens for `/` on every page. When you press it (and you are not already typing in a field), it finds the most likely search input and focuses it. It is deliberately non-destructive:

- **Defers to the site.** If the site already handles `/` itself (GitHub, npm, MDN), it backs off by checking `event.defaultPrevented` and does nothing.
- **Never swallows the key for nothing.** It only calls `preventDefault()` after a field has actually received focus. If it finds no field -- or focus fails -- the `/` types through normally.
- **Ignores** `/` while you are focused in an input, textarea, select, or contenteditable, and ignores modifier/IME keystrokes.

Search fields are matched with a prioritized selector list (see `src/content.js`) covering both `<input>` and `<textarea>` boxes, and only visible, enabled, focusable fields are accepted. If nothing turns up in the page itself, it searches open shadow roots, so search boxes built as web components (Reddit) are found too.

### Known limitations

- Search inputs inside a **closed** shadow root are not found; only open roots are searched, to keep the extension pure DOM with no `chrome.*` APIs.
- Search boxes inside iframes are not matched (`all_frames: false`).


## Install (unpacked)

1. Open `chrome://extensions`.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select this folder.
4. Visit any site and press `/`.


## Picking up a change

There is no build step, but the browser does not pick up an edit on its own. **Quitting Chrome is not necessary** -- it is also not sufficient on its own, so don't reach for it. Two reloads are what matter:

1. **Reload the extension.** `chrome://extensions` → the reload icon on the Slash to Search card. Needed for any edit to `src/content.js` or `manifest.json`. Don't assume it happened by itself.
2. **Reload the tab you are testing in.** This is the step that gets missed. Reloading the extension does not replace a content script that is already running in an open tab -- the old copy stays live until that page navigates or reloads, so a stale tab will keep showing the old behavior and look like the fix failed.

A tab opened *after* the extension reload already has the new script, so it needs no further reload.

None of this applies to the `evaluate_script` testing path in `test/harness.js`, which injects the current source directly and never involves the installed extension.
