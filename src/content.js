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
    // field laid out but unfocusable, so focus() would silently fail.
    if (element.closest('[inert]')) {
      return false;
    }

    if (element.getClientRects().length === 0) {
      return false;
    }

    const style = window.getComputedStyle(element);

    return style.visibility !== 'hidden' && style.display !== 'none';
  }

  function findSearchField() {
    for (const selector of SEARCH_SELECTORS) {
      for (const candidate of document.querySelectorAll(selector)) {
        if (isUsable(candidate)) {
          return candidate;
        }
      }
    }

    return null;
  }

  function onKeydown(event) {
    if (event.key !== '/') {
      return;
    }

    // The site handled "/" itself (e.g. Reddit, YouTube, GitHub); defer to it.
    if (event.defaultPrevented) {
      return;
    }

    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) {
      return;
    }

    if (isEditableTarget(event.target) || isEditableTarget(document.activeElement)) {
      return;
    }

    const field = findSearchField();

    // Nothing to focus, so let "/" type through instead of swallowing it.
    if (!field) {
      return;
    }

    field.focus();

    // Only claim the keystroke once focus actually landed; if something blocked
    // it, let "/" type through rather than swallowing it for nothing.
    if (document.activeElement !== field) {
      return;
    }

    event.preventDefault();

    if (typeof field.select === 'function') {
      field.select();
    }
  }

  document.addEventListener('keydown', onKeydown);
})();
