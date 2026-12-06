const paths = {
  appearance: '<path d="M20 15.7A8.2 8.2 0 0 1 8.3 4a8.3 8.3 0 1 0 11.7 11.7Z"/><path d="M17 5v4m-2-2h4"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  book: '<path d="M12 6.5C8.9 4.3 5.8 4.2 3 5.6v13c2.8-1.4 5.9-1.3 9 .9m0-13c3.1-2.2 6.2-2.3 9-.9v13c-2.8-1.4-5.9-1.3-9 .9m0-13v13"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  empty: '<path d="m4 12 3-6h10l3 6v6H4Z"/><path d="M4 12h5l1.5 2h3L15 12h5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  offline: '<path d="M4 4l16 16M4 9a11.5 11.5 0 0 1 16 .5M6.5 13a8.1 8.1 0 0 1 3.9-1.7m6.9 2.1a6 6 0 0 0-2.2-1.4m-5.8 4a3.7 3.7 0 0 1 5.4 0m-2.7 3h.01"/>',
  warning: '<path d="M12 4 3 20h18L12 4Z"/><path d="M12 10v4m0 3h.01"/>',
} as const;

export type IconName = keyof typeof paths;

export function icon(name: IconName) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  node.setAttribute('viewBox', '0 0 24 24');
  node.setAttribute('aria-hidden', 'true');
  node.setAttribute('focusable', 'false');
  node.classList.add('fi-icon');
  if (name === 'arrow') node.dataset.directional = '';
  node.innerHTML = paths[name];
  return node;
}
