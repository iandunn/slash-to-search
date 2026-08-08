// Lightweight test harness for the Chrome DevTools MCP.
//
// The extension has no build step, so we verify the real content script against
// live sites like this:
//
//   1. navigate_page      -> the target site
//   2. evaluate_script    -> paste the contents of src/content.js (registers the
//                            keydown listener in the page's main world)
//   3. evaluate_script    -> paste this file, then call window.__s2sTest.reset()
//                            to move focus off any field and onto the body
//   4. press_key "/"      -> a real, trusted keystroke
//   5. evaluate_script    -> return window.__s2sTest.describeActive() and compare
//                            against the `expects` value in sites.json
//
// A site that `expects: "fallback"` should report isSearchField === true.
// A site that `expects: "defer"` should still land on its own search field via
// the site's native handler, and must not throw or focus the wrong element.
//
// Inject the content script after load rather than with navigate_page's
// initScript: registering our listener before the site's would make us run
// first and see defaultPrevented === false, faking a pass on the defer sites.
//
// On a site whose search box lives in a shadow root, press "/" a second time
// afterwards. It must type a literal "/" into the box; if it re-selects the
// field instead, the editable-target guard has lost track across the boundary.

window.__s2sTest = {
  reset() {
    const active = document.activeElement;

    if (active && typeof active.blur === 'function') {
      active.blur();
    }

    document.body.setAttribute('tabindex', '-1');
    document.body.focus();

    return this.describeActive();
  },

  // document.activeElement stops at a shadow host, so descend to the field that
  // really has focus (e.g. Reddit's search box, two web components deep).
  deepActiveElement() {
    let active = document.activeElement;

    while (active && active.shadowRoot && active.shadowRoot.activeElement) {
      active = active.shadowRoot.activeElement;
    }

    return active;
  },

  isSearchField(element) {
    if (!element || (element.tagName !== 'INPUT' && element.tagName !== 'TEXTAREA')) {
      return false;
    }

    const haystack = [
      element.type,
      element.name,
      element.id,
      element.placeholder,
      element.getAttribute('aria-label'),
      element.getAttribute('role'),
      element.closest('[role="search"]') ? 'search' : '',
    ]
      .join(' ')
      .toLowerCase();

    return element.type === 'search' || element.name === 'q' || haystack.includes('search');
  },

  describeActive() {
    const active = this.deepActiveElement();

    return {
      tag: active ? active.tagName : null,
      inShadowDom: active ? active.getRootNode() !== document : false,
      type: active ? active.getAttribute('type') : null,
      name: active ? active.getAttribute('name') : null,
      id: active ? active.id : null,
      ariaLabel: active ? active.getAttribute('aria-label') : null,
      placeholder: active ? active.getAttribute('placeholder') : null,
      isSearchField: this.isSearchField(active),
    };
  },
};
