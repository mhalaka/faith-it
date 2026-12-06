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
  home: '<path d="m3 10 9-7 9 7m-2-1v11H5V9m4 11v-6h6v6"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  prayer: '<path d="M12 3v18m-5-13h10"/><path d="M7 18c-2-1-3-3-3-5m13 5c2-1 3-3 3-5"/>',
  journal: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18m3-12h4m-4 4h4"/>',
  flame: '<path d="M12 22c-4 0-7-3-7-7 0-2.5 1.4-5 3-6-.1 2 1 3 2 3 1-3 4-5 3-10 3 2 6 7 6 13a7 7 0 0 1-7 7Z"/><path d="M9 19c0-2 2-3 3-5 1 2 3 3 3 5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',
  star: '<path d="m12 3 2.7 5.6 6.3.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.5l6.3-.9Z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/>',
  bell: '<path d="M5 17h14l-2-4V9a5 5 0 0 0-10 0v4l-2 4Zm5 3a2 2 0 0 0 4 0"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  sliders: '<path d="M3 6h4m5 0h9M3 12h10m5 0h3M3 18h4m5 0h9"/><circle cx="9.5" cy="6" r="2"/><circle cx="15.5" cy="12" r="2"/><circle cx="9.5" cy="18" r="2"/>',
  people: '<circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-16a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v2"/>',
  music: '<path d="M9 18V5l11-2v13M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="16" rx="3" ry="2"/>',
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
