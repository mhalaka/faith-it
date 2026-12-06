import { button } from './controls.ts';
import { componentId, element } from './dom.ts';

export function tabs(label: string, pages: readonly [{ label: string; content: HTMLElement }, ...{ label: string; content: HTMLElement }[]]) {
  const widget = element('div', 'fi-tabs');
  const bar = element('div', 'fi-tab-list');
  bar.setAttribute('role', 'tablist');
  bar.setAttribute('aria-label', label);
  widget.append(bar);

  const entries = pages.map(({ label: name, content }) => {
    const control = button(name, { variant: 'quiet' });
    control.id = componentId('tab');
    control.setAttribute('role', 'tab');
    const panel = element('div', 'fi-tab-panel');
    panel.id = `${control.id}-panel`;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', control.id);
    panel.tabIndex = 0;
    control.setAttribute('aria-controls', panel.id);
    panel.append(content);
    bar.append(control);
    widget.append(panel);
    return { control, panel };
  });

  function select(index: number, focus = false) {
    for (const [current, { control, panel }] of entries.entries()) {
      const selected = index === current;
      control.setAttribute('aria-selected', String(selected));
      control.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
      if (selected && focus) control.focus();
    }
  }

  for (const [index, { control }] of entries.entries()) {
    control.addEventListener('click', () => select(index));
    control.addEventListener('keydown', (event) => {
      const forward = getComputedStyle(bar).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      const count = entries.length;
      switch (event.key) {
        case 'Home': event.preventDefault(); select(0, true); return;
        case 'End': event.preventDefault(); select(count - 1, true); return;
        case 'ArrowLeft':
        case 'ArrowRight': {
          const step = event.key === forward ? 1 : -1;
          event.preventDefault();
          select((index + count + step) % count, true);
          return;
        }
      }
    });
  }
  select(0);
  return widget;
}

export function navigation(label: string, links: readonly { label: string; href: string }[]) {
  const node = element('nav', 'fi-nav');
  const list = element('ul');
  node.setAttribute('aria-label', label);
  for (const link of links) {
    const item = element('li');
    const anchor = element('a', 'fi-nav-link', link.label);
    anchor.href = link.href;
    item.append(anchor);
    list.append(item);
  }
  node.append(list);
  return node;
}
