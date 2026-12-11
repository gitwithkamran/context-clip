/*
 * Runs in the page after lib/md.js. The value of the last expression is
 * returned to the popup. Nothing is sent anywhere.
 */
(() => {
  const clip = globalThis.ContextClip;
  const selection = window.getSelection();
  let root;
  let scope = 'page';
  if (selection && selection.rangeCount > 0 && !selection.isCollapsed &&
      selection.toString().trim().length > 0) {
    root = document.createElement('div');
    for (let i = 0; i < selection.rangeCount; i += 1) {
      root.appendChild(selection.getRangeAt(i).cloneContents());
    }
    scope = 'selection';
  } else {
    root = clip.pickMain(document);
  }
  const body = clip.toMarkdown(root);
  const title = (document.title || '').trim();
  const head = (title ? '# ' + title + '\n\n' : '') + 'Source: ' + location.href + '\n\n';
  const markdown = head + body;
  return { scope, markdown, empty: body.length === 0, ...clip.stats(markdown) };
})();
