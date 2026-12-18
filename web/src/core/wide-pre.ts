// Wide code output (a terminal transcript, a rights matrix) scrolls sideways
// inside its own block, so the page itself never scrolls sideways. On a phone
// the scrollbar stays hidden until the block is touched, so a learner does not
// see that the columns go on beyond the right edge (persona report
// reviews/C1/15-olga). A block whose text is cut off gets `data-wide` with the
// side or sides that hide text, and the stylesheet fades the block out there
// (base.css); the mark follows the block's size and its scroll position.

/** Marks one block: `data-wide` lists the sides where text is hidden ("right", "left right", "left"). */
export function markWidePre(pre: HTMLElement): void {
  // Text starts after the block's padding: a scroll within the padding hides no text, and the left
  // fade is never wider than what the scroll hid, so it does not cover the first letters (personas C1
  // round 2, 18.12.2026: the first letter of every line was under the fade).
  const cs = typeof getComputedStyle === 'function' ? getComputedStyle(pre) : undefined;
  const padLeft = parseFloat(cs?.paddingLeft ?? '') || 0;
  const padRight = parseFloat(cs?.paddingRight ?? '') || 0;
  const hiddenLeft = pre.scrollLeft > padLeft + 1;
  const hiddenRight = pre.scrollLeft + pre.clientWidth < pre.scrollWidth - padRight - 1;
  const fade = `${Math.round(Math.min(48, Math.max(0, pre.scrollLeft - padLeft)))}px`;
  if (hiddenLeft && pre.style.getPropertyValue('--fade-left') !== fade) pre.style.setProperty('--fade-left', fade);
  const v = [hiddenLeft ? 'left' : '', hiddenRight ? 'right' : ''].filter(Boolean).join(' ');
  if (v) {
    if (pre.getAttribute('data-wide') !== v) pre.setAttribute('data-wide', v);
  } else if (pre.hasAttribute('data-wide')) pre.removeAttribute('data-wide');
}

/** Watches every `pre` on the page, now and later. Returns a function that stops watching. */
export function installWidePre(root: HTMLElement = document.body): () => void {
  if (typeof MutationObserver === 'undefined') return () => {};
  const seen = new WeakSet<HTMLElement>();
  // Without ResizeObserver (old browsers, tests) a block is marked when it appears and when it scrolls.
  const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver((entries) => entries.forEach((e) => markWidePre(e.target as HTMLElement)));
  const watch = (pre: HTMLElement) => {
    markWidePre(pre);
    if (seen.has(pre)) return;
    seen.add(pre);
    sizes?.observe(pre);
  };
  const scan = (n: Node) => {
    if (!(n instanceof HTMLElement)) return;
    if (n.tagName === 'PRE') watch(n);
    n.querySelectorAll?.('pre').forEach((p) => watch(p as HTMLElement));
  };
  scan(root);
  const changes = new MutationObserver((records) => {
    for (const r of records) {
      r.addedNodes.forEach(scan);
      // New text in a block already on the page may make it wider.
      const pre = (r.target instanceof HTMLElement ? r.target : r.target.parentElement)?.closest('pre');
      if (pre) watch(pre as HTMLElement);
    }
  });
  changes.observe(root, { childList: true, subtree: true, characterData: true });
  // Scroll events do not bubble, so one listener in the capture phase serves every block.
  const onScroll = (e: Event) => { if (e.target instanceof HTMLElement && e.target.tagName === 'PRE') markWidePre(e.target); };
  document.addEventListener('scroll', onScroll, { capture: true, passive: true });
  return () => {
    sizes?.disconnect();
    changes.disconnect();
    document.removeEventListener('scroll', onScroll, { capture: true });
  };
}
