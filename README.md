# Slash to Search

A Chrome extension (Manifest V3) that focuses a page's search field when you press `/`, the way GitHub and Reddit do — but on every site.

## How it works

A content script listens for `/` on every page. When you press it (and you are not already typing in a field), it finds the most likely search input and focuses it. It is deliberately non-destructive:

- **Defers to the site.** If the site already handles `/` itself (GitHub, npm, MDN, Reddit, YouTube), it backs off by checking `event.defaultPrevented` and does nothing.
- **Never swallows the key for nothing.** It only calls `preventDefault()` after a field has actually received focus. If it finds no field — or focus fails — the `/` types through normally.
- **Ignores** `/` while you are focused in an input, textarea, select, or contenteditable, and ignores modifier/IME keystrokes.

Search fields are matched with a prioritized selector list (see `src/content.js`) covering both `<input>` and `<textarea>` boxes, and only visible, enabled, focusable fields are accepted.

### Known limitations

- Search inputs inside a closed/isolated shadow DOM are not found (e.g. Reddit's search web component). Shadow-piercing was left out intentionally to keep the extension simple.
- Search boxes inside iframes are not matched (`all_frames: false`).


## Install (unpacked)

1. Open `chrome://extensions`.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select this folder.
4. Visit any site and press `/`.
