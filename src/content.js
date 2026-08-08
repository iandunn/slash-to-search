(() => {
  'use strict';

  const SEARCH_SELECTORS = [
    'input[type="search"]',
    'input[name="search"]',
    'input[name="q"]',
    'textarea[name="q"]',
    'input[placeholder*="search" i]',
    'textarea[placeholder*="search" i]',
    'input[aria-label*="search" i]',
    'textarea[aria-label*="search" i]',
    '[role="search"] input',
    '[role="search"] textarea',
    'input[id*="search" i]',
    'textarea[id*="search" i]',
  ];

  // Input types that can't hold typed text, so matching one (e.g. a submit
  // button whose aria-label contains "search") would focus the wrong thing.
  const NON_TEXT_INPUT_TYPES = new Set([
    'button',
    'submit',
    'reset',
    'image',
    'checkbox',
    'radio',
    'hidden',
    'range',
    'color',
    'file',
  ]);

  // An event that starts inside a shadow tree is retargeted to the host by the
  // time it reaches the document, so the composed path is the only way to see
  // what the user is really typing in.
  function eventOrigin(event) {
    const path = event.composedPath();

    return path.length > 0 ? path[0] : event.target;
  }

  // document.activeElement reports the shadow host rather than the field inside
  // it, so descend until we reach the element that actually has focus.
  function deepActiveElement() {
    let active = document.activeElement;

    while (active && active.shadowRoot && active.shadowRoot.activeElement) {
      active = active.shadowRoot.activeElement;
    }

    return active;
  }

  function isEditableTarget(element) {
    if (!element) {
      return false;
    }

    const tag = element.tagName;

    return (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      element.isContentEditable === true
    );
  }

  // A matched selector is worthless if the field is hidden or unusable, so we
  // only accept something the user could actually type into.
  function isUsable(element) {
    if (!element || element.disabled || element.readOnly) {
      return false;
    }

    if (element.tagName === 'INPUT' && NON_TEXT_INPUT_TYPES.has(element.type)) {
      return false;
    }

    // An inert ancestor (e.g. a search modal that hasn't been opened) keeps the
    // field laid out but unfocusable, so focus() would silently fail. closest()
    // stops at a shadow root, so for a field inside a web component the
    // focus-verify in onKeydown is what catches an inert host.
    if (element.closest('[inert]')) {
      return false;
    }

    if (element.getClientRects().length === 0) {
      return false;
    }

    const style = window.getComputedStyle(element);

    return style.visibility !== 'hidden' && style.display !== 'none';
  }

  function findSearchFieldIn(root) {
    for (const selector of SEARCH_SELECTORS) {
      for (const candidate of root.querySelectorAll(selector)) {
        if (isUsable(candidate)) {
          return candidate;
        }
      }
    }

    return null;
  }

  function collectShadowRoots(root, found) {
    for (const element of root.querySelectorAll('*')) {
      if (element.shadowRoot) {
        found.push(element.shadowRoot);
        collectShadowRoots(element.shadowRoot, found);
      }
    }

    return found;
  }

  // Shadow roots are searched only after the document comes up empty. Searching
  // them alongside it would let a low-priority match inside a component beat a
  // high-priority one in the page, and would walk every element on the sites
  // that already work.
  function findSearchField() {
    const documentField = findSearchFieldIn(document);

    if (documentField) {
      return documentField;
    }

    // Sites like Reddit keep the real search box inside a web component, where
    // a document-level query can't reach it. Closed roots stay out of reach.
    for (const shadowRoot of collectShadowRoots(document, [])) {
      const field = findSearchFieldIn(shadowRoot);

      if (field) {
        return field;
      }
    }

    return null;
  }

  function onKeydown(event) {
    if (event.key !== '/') {
      return;
    }

    // The site handled "/" itself (e.g. GitHub, npm, MDN); defer to it.
    if (event.defaultPrevented) {
      return;
    }

    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) {
      return;
    }

    if (isEditableTarget(eventOrigin(event)) || isEditableTarget(deepActiveElement())) {
      return;
    }

    const field = findSearchField();

    // Nothing to focus, so let "/" type through instead of swallowing it.
    if (!field) {
      return;
    }

    field.focus();

    // Only claim the keystroke once focus actually landed; if something blocked
    // it, let "/" type through rather than swallowing it for nothing. The root
    // node is the document for a normal field and the shadow root for one
    // inside a web component, where document.activeElement reports the host.
    if (field.getRootNode().activeElement !== field) {
      return;
    }

    event.preventDefault();

    if (typeof field.select === 'function') {
      field.select();
    }
  }

  document.addEventListener('keydown', onKeydown);
})();
