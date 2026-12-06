import {
  availableFeatures, defaultDashboard, defaultNavigation, features, type ShellChange, type ShellData, type Widget,
} from '../../shared/shell.ts';
import { request } from '../account/api.ts';
import { accountCopy } from '../account/copy.ts';
import { feedback, submitForm } from '../account/ui.ts';
import { button, checkbox, selectField } from '../design-system/controls.ts';
import { element } from '../design-system/dom.ts';
import { notice } from '../design-system/surfaces.ts';
import type { Locale } from '../i18n/locales.ts';
import { shellCopy } from './copy.ts';

export function customizeLayout(data: ShellData, locale: Locale, changed: (change: ShellChange) => void) {
  const copy = shellCopy(locale);
  const text = accountCopy[locale];
  const root = element('div', 'shell-settings-grid');
  const navigationForm = element('form', 'fi-card shell-settings-card');
  const navigationStatus = feedback();
  const slots = data.navigation.map((key, index) => selectField(`${copy.label('slot')} ${new Intl.NumberFormat(locale).format(index + 1)}`,
    features.map((value) => ({ value, label: `${copy.feature(value)}${availableFeatures.has(value) ? '' : ` · ${copy.label('unavailable')}`}` })), key));
  // Choosing an occupied shortcut swaps the two slots, keeping each destination unique.
  slots.forEach(({ select }, index) => {
    select.addEventListener('change', () => {
      const old = select.dataset.previous!;
      const duplicate = slots.find((slot, other) => other !== index && slot.select.value === select.value);
      if (duplicate) {
        duplicate.select.value = old;
        duplicate.select.dataset.previous = old;
      }
      select.dataset.previous = select.value;
    });
    select.dataset.previous = select.value;
  });
  navigationForm.append(element('h2', '', copy.label('layoutNav')), ...slots.map(({ root: field }) => field));
  const navActions = submitForm(navigationForm, text.save, navigationStatus, text, locale, async () => {
    const change: ShellChange = { section: 'navigation', value: slots.map(({ select }) => select.value as ShellData['navigation'][number]) };
    await request('/shell/preferences', 'PATCH', change);
    changed(change);
    navigationStatus.replaceChildren(notice({ tone: 'success', title: copy.label('saved') }));
  });
  const resetNav = button(copy.label('reset'), { variant: 'quiet' });
  resetNav.addEventListener('click', () => {
    slots.forEach(({ select }, index) => { select.value = defaultNavigation[index]!; select.dataset.previous = select.value; });
  });
  navActions.append(resetNav);

  const dashboardForm = element('form', 'fi-card shell-settings-card');
  const dashboardStatus = feedback();
  const orderingStatus = feedback();
  const list = element('ol', 'shell-layout-list');
  let draft = data.dashboard.map((item) => ({ ...item }));
  let dragging: Widget | null = null;
  function rearrange(key: Widget, offset: number, focusOffset?: number) {
    const index = draft.findIndex((item) => item.key === key);
    const target = index + offset;
    if (index === -1 || target < 0 || target >= draft.length || target === index) return;
    const [moved] = draft.splice(index, 1);
    draft.splice(target, 0, moved!);
    renderWidgets();
    const row = list.children[target]!;
    const preferred = row.querySelector<HTMLButtonElement>(`[data-offset="${focusOffset}"]:not(:disabled)`);
    (preferred ?? row.querySelector<HTMLInputElement>('input'))?.focus();
    orderingStatus.textContent = `${copy.widget(key)} · ${new Intl.NumberFormat(locale).format(target + 1)} / ${new Intl.NumberFormat(locale).format(draft.length)}`;
  }

  function renderWidgets() {
    list.replaceChildren(...draft.map(({ key, visible }, index) => {
      const row = element('li');
      row.draggable = true;
      const enabled = checkbox(copy.widget(key), visible);
      enabled.input.addEventListener('change', () => { draft[index]!.visible = enabled.input.checked; });
      const moves = element('div', 'shell-order-actions');
      for (const offset of [-1, 1]) {
        const action = button(`${copy.label(offset === -1 ? 'previous' : 'next')} — ${copy.widget(key)}`,
          { variant: 'quiet', icon: 'chevron', iconOnly: true });
        action.dataset.offset = String(offset);
        action.disabled = !draft[index + offset];
        action.addEventListener('click', () => rearrange(key, offset, offset));
        moves.append(action);
      }
      row.addEventListener('dragstart', (event) => {
        const target = event.target;
        if (target instanceof Element && target !== row && target.closest('label, button')) { event.preventDefault(); return; }
        dragging = key;
        event.dataTransfer?.setData('text/plain', key);
      });
      row.addEventListener('dragover', (event) => { if (dragging) event.preventDefault(); });
      row.addEventListener('dragend', () => { dragging = null; });
      row.addEventListener('drop', (event) => {
        event.preventDefault();
        if (dragging) rearrange(dragging, index - draft.findIndex((item) => item.key === dragging));
        dragging = null;
      });
      row.append(enabled.root, moves);
      return row;
    }));
  }
  renderWidgets();
  orderingStatus.classList.add('fi-sr-only');
  dashboardForm.append(element('h2', '', copy.label('layoutWidgets')), list, orderingStatus);
  const dashboardActions = submitForm(dashboardForm, text.save, dashboardStatus, text, locale, async () => {
    const change: ShellChange = { section: 'dashboard', value: draft.map((item) => ({ ...item })) };
    await request('/shell/preferences', 'PATCH', change);
    changed(change);
    dashboardStatus.replaceChildren(notice({ tone: 'success', title: copy.label('saved') }));
  });
  const resetDashboard = button(copy.label('reset'), { variant: 'quiet' });
  resetDashboard.addEventListener('click', () => { draft = defaultDashboard.map((item) => ({ ...item })); renderWidgets(); });
  dashboardActions.append(resetDashboard);
  root.append(navigationForm, dashboardForm);
  return root;
}
