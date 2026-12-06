import { button } from './controls.ts';
import { componentId, element } from './dom.ts';

export function dialog(title: string, closeLabel: string, children: readonly HTMLElement[]) {
  const node = element('dialog', 'fi-dialog');
  const header = element('div', 'fi-dialog-header');
  const heading = element('h2', '', title);
  heading.id = componentId('dialog-heading');
  node.setAttribute('aria-labelledby', heading.id);
  const close = button(closeLabel, { variant: 'quiet', icon: 'close', iconOnly: true });
  close.autofocus = true;
  close.addEventListener('click', () => node.close());
  header.append(heading, close);
  node.append(header, ...children);

  let opener: HTMLElement | null = null;
  node.addEventListener('close', () => {
    if (opener?.isConnected) opener.focus();
    opener = null;
  });
  return {
    node,
    open(trigger?: HTMLElement) {
      if (node.open) return;
      opener = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
      node.showModal();
    },
  };
}

type MenuAction = { label: string; onSelect: () => void };

export function menu(label: string, actions: readonly [MenuAction, ...MenuAction[]]) {
  const root = element('div', 'fi-menu');
  const trigger = button(label, { icon: 'chevron' });
  const popup = element('ul', 'fi-menu-popup');
  const id = componentId('menu');
  trigger.id = `${id}-trigger`;
  trigger.setAttribute('aria-haspopup', 'menu');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-controls', id);
  popup.id = id;
  popup.hidden = true;
  popup.setAttribute('role', 'menu');
  popup.setAttribute('aria-labelledby', trigger.id);

  function close(restore = false) {
    if (popup.hidden) return;
    popup.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', outside);
    if (restore) trigger.focus();
  }

  function outside(event: PointerEvent) {
    if (event.target instanceof Node && !root.contains(event.target)) {
      const focusedItem = popup.contains(document.activeElement);
      close(focusedItem);
    }
  }

  const items = actions.map(({ label: itemLabel, onSelect }) => {
    const item = element('li');
    item.setAttribute('role', 'none');
    const action = button(itemLabel, { variant: 'quiet' });
    action.setAttribute('role', 'menuitem');
    action.tabIndex = -1;
    action.addEventListener('click', () => { close(true); onSelect(); });
    item.append(action);
    popup.append(item);
    return action;
  });

  function open(index: number) {
    popup.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    document.addEventListener('pointerdown', outside);
    items[index]?.focus();
  }

  trigger.addEventListener('click', () => { if (popup.hidden) open(0); else close(true); });
  trigger.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    open(event.key === 'ArrowDown' ? 0 : items.length - 1);
  });
  popup.addEventListener('keydown', (event) => {
    const index = items.findIndex((item) => item === document.activeElement);
    const count = items.length;
    switch (event.key) {
      case 'Escape': event.preventDefault(); close(true); return;
      case 'Tab': close(true); return;
      case 'ArrowDown': event.preventDefault(); items[(index + 1) % count]?.focus(); return;
      case 'ArrowUp': event.preventDefault(); items[(index + count - 1) % count]?.focus(); return;
      case 'Home': event.preventDefault(); items[0]?.focus(); return;
      case 'End': event.preventDefault(); items[count - 1]?.focus(); return;
    }
    if (event.key.length === 1 && /\p{L}/u.test(event.key)) {
      const match = actions.findIndex(({ label: text }) => text.toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase()));
      if (match >= 0) items[match]?.focus();
    }
  });
  root.addEventListener('focusout', (event) => {
    if (event.relatedTarget instanceof Node && !root.contains(event.relatedTarget)) close();
  });
  root.append(trigger, popup);
  return root;
}

export function tooltip(trigger: HTMLElement, text: string) {
  const root = element('span', 'fi-tooltip-anchor');
  const bubble = element('span', 'fi-tooltip', text);
  bubble.id = componentId('tooltip');
  bubble.setAttribute('role', 'tooltip');
  bubble.hidden = true;
  const description = trigger.getAttribute('aria-describedby');
  trigger.setAttribute('aria-describedby', description ? `${description} ${bubble.id}` : bubble.id);
  let pointer = false;
  let focus = false;
  let dismissed = false;

  function update() {
    if (!pointer && !focus) dismissed = false;
    bubble.hidden = dismissed || (!pointer && !focus);
    if (bubble.hidden) document.removeEventListener('keydown', escape);
    else document.addEventListener('keydown', escape);
  }

  function escape(event: KeyboardEvent) {
    if (event.key !== 'Escape') return;
    dismissed = true;
    update();
  }

  root.addEventListener('pointerenter', () => { pointer = true; update(); });
  root.addEventListener('pointerleave', () => { pointer = false; update(); });
  trigger.addEventListener('focus', () => { focus = true; update(); });
  trigger.addEventListener('blur', () => { focus = false; update(); });
  root.append(trigger, bubble);
  return root;
}
