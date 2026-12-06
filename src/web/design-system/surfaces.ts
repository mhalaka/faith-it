import { button } from './controls.ts';
import { element } from './dom.ts';
import { icon, type IconName } from './icons.ts';

export function card(title: string, content: readonly HTMLElement[]) {
  const node = element('article', 'fi-card');
  node.append(element('h3', '', title), ...content);
  return node;
}

export function itemList(items: readonly { title: string; description?: string; icon?: IconName }[]) {
  const list = element('ul', 'fi-list');
  list.setAttribute('role', 'list');
  for (const item of items) {
    const row = element('li');
    const text = element('div');
    const title = element('strong', '', item.title);
    title.dir = 'auto';
    text.append(title);
    if (item.description) {
      const description = element('p', 'fi-muted', item.description);
      description.dir = 'auto';
      text.append(description);
    }
    if (item.icon) row.append(icon(item.icon));
    row.append(text);
    list.append(row);
  }
  return list;
}

const noticeIcons = { info: 'info', success: 'check', warning: 'warning', error: 'warning' } as const;
type Tone = keyof typeof noticeIcons;

export function notice(options: { tone: Tone; title: string; message?: string; live?: 'status' | 'alert'; dismiss?: { label: string; restoreFocus: HTMLElement } }) {
  const node = element('div', 'fi-notice');
  node.dataset.tone = options.tone;
  const text = element('div');
  if (options.live) text.setAttribute('role', options.live);
  text.append(element('strong', '', options.title));
  if (options.message) text.append(element('p', '', options.message));
  node.append(icon(noticeIcons[options.tone]), text);
  const dismissal = options.dismiss;
  if (dismissal) {
    const close = button(dismissal.label, { variant: 'quiet', icon: 'close', iconOnly: true });
    close.addEventListener('click', () => { node.remove(); dismissal.restoreFocus.focus(); });
    node.append(close);
  }
  return node;
}

export function state(kind: 'empty' | 'error', title: string, message: string, action?: HTMLElement) {
  const node = element('div', 'fi-state');
  node.dataset.kind = kind;
  node.append(icon(kind === 'empty' ? 'empty' : 'warning'), element('h3', '', title), element('p', 'fi-muted', message));
  if (action) node.append(action);
  return node;
}

export function skeleton(label: string) {
  const node = element('div', 'fi-skeleton');
  node.setAttribute('role', 'status');
  const shape = element('span', 'fi-skeleton-shape');
  shape.setAttribute('aria-hidden', 'true');
  shape.append(element('span'), element('span'), element('span'));
  node.append(element('span', 'fi-sr-only', label), shape);
  return node;
}

export function progress(label: string, value: number, max: number, displayValue: string) {
  const root = element('label', 'fi-progress');
  const row = element('span', 'fi-progress-label');
  const percent = element('span', 'fi-muted', displayValue);
  percent.setAttribute('aria-hidden', 'true');
  row.append(element('span', '', label), percent);
  const meter = element('progress');
  meter.max = max;
  meter.value = value;
  root.append(row, meter);
  return root;
}
