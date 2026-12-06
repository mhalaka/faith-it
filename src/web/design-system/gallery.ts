import './gallery.css';
import { localeFormatters, type Locale } from '../i18n/locales.ts';
import { messages } from '../i18n/messages.ts';
import { button, selectField, textField } from './controls.ts';
import { element } from './dom.ts';
import { galleryCopy, samples } from './gallery-copy.ts';
import { navigation, tabs } from './navigation.ts';
import { dialog, menu, tooltip } from './overlays.ts';
import { applyReadingPreferences, reading, readingPreferences, readingSizes, readingSpacings } from './reading.ts';
import { card, itemList, notice, progress, skeleton, state } from './surfaces.ts';

const brandColors = [
  { token: 'midnight', name: 'Midnight', hex: '#172435' },
  { token: 'gold', name: 'Gold', hex: '#C6A76A' },
  { token: 'ivory', name: 'Ivory', hex: '#F7F6F2' },
  { token: 'slate', name: 'Slate', hex: '#8090A2' },
] as const;

function section(id: string, title: string, children: readonly HTMLElement[]) {
  const block = element('section', 'gallery-section');
  const label = element('h2', '', title);
  block.id = id;
  label.id = `${id}-heading`;
  block.setAttribute('aria-labelledby', label.id);
  label.tabIndex = -1;
  block.append(label, ...children);
  return block;
}

function grid(items: readonly HTMLElement[]) {
  const node = element('div', 'gallery-grid');
  node.append(...items);
  return node;
}

export function showGallery(locale: Locale) {
  const copy = galleryCopy[locale];
  const settingsCopy = messages[locale];
  const main = document.querySelector<HTMLElement>('#main-content')!;
  main.classList.add('gallery');
  document.title = 'Midnight & Gold · Faith It';

  const heading = element('h1', '', 'Midnight & Gold');
  heading.lang = 'en';
  heading.dir = 'ltr';
  const intro = element('header', 'gallery-header');
  intro.append(heading, element('p', 'fi-muted', copy.intro));
  const links = [
    { href: '#controls', label: copy.controls },
    { href: '#feedback', label: copy.feedback },
    { href: '#reading', label: copy.reading },
  ];
  const navigator = navigation(`${copy.controls} · ${copy.feedback} · ${copy.reading}`, links);

  const swatches = element('ul', 'gallery-swatches');
  swatches.setAttribute('role', 'list');
  for (const color of brandColors) {
    const item = element('li');
    const swatch = element('span', 'gallery-swatch');
    swatch.dataset.swatch = color.token;
    swatch.setAttribute('aria-hidden', 'true');
    const name = element('strong', '', color.name);
    name.lang = 'en';
    const hex = element('bdi', 'fi-muted', color.hex);
    item.append(swatch, name, hex);
    swatches.append(item);
  }

  const noticeSlot = element('div', 'fi-stack');
  noticeSlot.setAttribute('aria-live', 'polite');
  const showNotice = button(copy.showNotice, { variant: 'primary', icon: 'check' });
  function publishNotice() {
    noticeSlot.replaceChildren(notice({ tone: 'success', title: copy.saved, dismiss: { label: copy.dismiss, restoreFocus: showNotice } }));
  }

  showNotice.addEventListener('click', publishNotice);
  const clear = button(copy.clearNotices, { variant: 'danger' });
  clear.addEventListener('click', () => noticeSlot.replaceChildren());
  const disabled = button(copy.disabled);
  disabled.disabled = true;
  const help = button(copy.help, { variant: 'quiet', icon: 'info' });
  const actions = element('div', 'gallery-actions');
  actions.append(showNotice, clear, disabled, tooltip(help, copy.helpText));

  const field = textField({ label: copy.email, name: 'example-email', hint: copy.emailHint, type: 'email', required: true });
  const form = element('form', 'fi-stack');
  form.noValidate = true;
  const formStatus = element('div');
  formStatus.setAttribute('role', 'status');
  field.input.addEventListener('input', () => { field.setError(); formStatus.replaceChildren(); });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!field.input.validity.valid) {
      field.setError(copy.emailError);
      field.input.focus();
      return;
    }
    field.setError();
    formStatus.replaceChildren(notice({ tone: 'success', title: copy.valid }));
  });
  const submit = button(copy.validate, { type: 'submit', variant: 'primary' });
  form.append(field.root, submit, formStatus);

  const example = dialog(copy.dialogTitle, settingsCopy.close, [element('p', 'fi-muted', copy.dialogCopy)]);
  document.body.append(example.node);
  const dialogTrigger = button(copy.openDialog);
  dialogTrigger.setAttribute('aria-haspopup', 'dialog');
  dialogTrigger.addEventListener('click', () => example.open(dialogTrigger));
  function goToReading() {
    const reader = document.querySelector<HTMLElement>('#reading-heading');
    reader?.focus();
    reader?.scrollIntoView({ block: 'start' });
  }
  const options = menu(copy.options, [
    { label: copy.showNotice, onSelect: publishNotice },
    { label: copy.goToReading, onSelect: goToReading },
  ]);
  const overlays = element('div', 'gallery-actions');
  overlays.append(dialogTrigger, options);

  const notes = itemList([{ title: copy.bible, icon: 'book' }, { title: copy.prayer }, { title: copy.journal }]);
  const linkedReading = button(copy.goToReading, { icon: 'arrow', variant: 'quiet' });
  linkedReading.addEventListener('click', goToReading);

  const controls = section('controls', copy.controls, [grid([
    card(copy.buttons, [actions, noticeSlot]),
    card(copy.fields, [form]),
    card(copy.overlays, [overlays]),
    card(copy.lists, [notes, linkedReading]),
  ])]);

  const messagesCard = card(copy.notifications, [
    notice({ tone: 'info', title: copy.info }),
    notice({ tone: 'success', title: copy.saved }),
    notice({ tone: 'warning', title: copy.warning }),
    notice({ tone: 'error', title: copy.failed }),
  ]);
  const display = localeFormatters(locale).percent(0.64);
  const progressCard = card(copy.loadingProgress, [skeleton(copy.loading), progress(copy.readingProgress, 64, 100, display)]);

  const emptySlot = element('div');
  const addItem = button(copy.addItem);
  const empty = state('empty', copy.empty, copy.emptyCopy, addItem);
  const errorSlot = element('div');
  const retry = button(copy.retry, { variant: 'secondary' });
  function replaceState(slot: HTMLElement, replacement: HTMLElement) {
    replacement.tabIndex = -1;
    slot.replaceChildren(replacement);
    replacement.focus();
  }
  addItem.addEventListener('click', () => replaceState(emptySlot, itemList([{ title: copy.sampleItem, description: copy.sampleDetail, icon: 'book' }])));
  retry.addEventListener('click', () => replaceState(errorSlot, notice({ tone: 'success', title: copy.loaded, live: 'status' })));
  emptySlot.append(empty);
  errorSlot.append(state('error', copy.failed, copy.errorCopy, retry));
  const feedback = section('feedback', copy.feedback, [grid([messagesCard, progressCard, emptySlot, errorSlot])]);

  const readingSettings = readingPreferences();
  const size = selectField(copy.readingSize, readingSizes.map((value) => ({ value, label: copy[value] })), readingSettings.size);
  const spacing = selectField(copy.readingSpacing, readingSpacings.map((value) => ({ value, label: copy[value] })), readingSettings.spacing);
  const readingControls = element('div', 'gallery-reader-controls');
  readingControls.append(size.root, spacing.root);
  function applyReading() { applyReadingPreferences(size.select.value, spacing.select.value); }
  readingControls.addEventListener('change', applyReading);
  applyReading();

  const latin = locale === 'fr' ? 'fr' : 'en';
  const reader = tabs(copy.readingFonts, [
    { label: copy.latin, content: reading(latin, samples[latin].title, [samples[latin].paragraph]) },
    { label: copy.arabic, content: reading('ar', samples.ar.title, [samples.ar.paragraph]) },
    { label: copy.coptic, content: reading('cop', samples.cop.title, [samples.cop.paragraph]) },
  ]);
  main.replaceChildren(intro, navigator, section('brand', copy.brand, [swatches]), controls, feedback,
    section('reading', copy.reading, [readingControls, reader]));
  const target = document.getElementById(location.hash.slice(1));
  if (target && main.contains(target)) target.scrollIntoView();
}
