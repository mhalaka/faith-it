import { safeAppDestination } from '../../shared/shell.ts';
import { ageBands, goalOptions, translations, type Account, type AccountSettings } from '../../shared/account.ts';
import { button, checkbox, selectField, textField } from '../design-system/controls.ts';
import { element } from '../design-system/dom.ts';
import { notice } from '../design-system/surfaces.ts';
import { localeNames, locales, type Locale } from '../i18n/locales.ts';
import { messages } from '../i18n/messages.ts';
import { savePreference } from '../preferences.ts';
import { request, RequestError } from './api.ts';
import { accountCopy } from './copy.ts';
import { accountUrl, feedback, panel, showError, submitForm } from './ui.ts';

const translationsLabels = { nkjv: 'New King James Version', lsg1910: 'Louis Segond 1910', vandyke: 'Van Dyke · فان دايك' };

export function saveLocalAppearance(settings: AccountSettings) {
  savePreference('faith-it.appearance.v1', `${settings.appearance.theme}:${Number(settings.appearance.highContrast)}:${Number(settings.appearance.reducedMotion)}`);
  savePreference('faith-it.locale', settings.language);
}

export function settingsForm(account: Account, locale: Locale, mode: 'onboarding' | 'profile' | 'settings') {
  const copy = accountCopy[locale];
  const shellCopy = messages[locale];
  const current = account.settings;
  const destination = safeAppDestination(new URLSearchParams(location.search).get('next')) ?? '/app';
  const form = element('form', 'account-form');
  const heading = mode === 'onboarding' ? copy.onboarding : mode === 'profile' ? copy.profile : copy.settings;
  const title = element('h1', '', heading);
  const status = feedback();
  if (mode === 'onboarding') form.append(element('p', 'fi-muted', copy.onboardHelp));

  const display = textField({ label: copy.displayName, name: 'displayName' });
  display.input.maxLength = 80;
  display.input.setAttribute('autocomplete', 'nickname');
  display.input.value = current.displayName;
  const saint = textField({ label: copy.patronSaint, name: 'patronSaint' });
  saint.input.maxLength = 100;
  saint.input.value = current.patronSaint;
  const church = textField({ label: copy.church, name: 'homeChurch' });
  church.input.maxLength = 100;
  church.input.value = current.homeChurch;
  const age = selectField(copy.age, ageBands.map((value) => ({ value, label: copy[value] })), current.ageBand);
  const visibility = selectField(copy.visibility, [{ value: 'private', label: copy.private }, { value: 'connections', label: copy.connections }], current.visibility);
  const friends = selectField(copy.requests, [{ value: 'none', label: copy.none }, { value: 'connections', label: copy.connections }], current.friendRequests);

  const language = selectField(copy.language, locales.map((value) => ({ value, label: localeNames[value] })), current.language);
  for (const option of language.select.options) option.lang = option.value;
  const bible = selectField(copy.bible, [{ value: '', label: copy.noPreference },
    ...translations.map((value) => ({ value, label: translationsLabels[value] }))], current.translation ?? '');
  const goals = goalOptions.map((value) => ({ value, ...checkbox(copy[value], current.spiritualInterests.includes(value)) }));
  const goalGroup = element('fieldset', 'account-choices');
  goalGroup.append(element('legend', 'fi-label', copy.goals), ...goals.map(({ root }) => root));

  const appearance = selectField(shellCopy.theme, (['auto', 'light', 'dark'] as const).map((value) => ({ value, label: shellCopy[value] })), current.appearance.theme);
  const contrast = checkbox(shellCopy.contrast, current.appearance.highContrast);
  const motion = checkbox(shellCopy.motion, current.appearance.reducedMotion);
  const reminder = checkbox(copy.reminders, current.notifications.reminders);
  const community = checkbox(copy.community, current.notifications.community);
  const journal = selectField(copy.journalPrivacy, [{ value: 'local', label: copy.local }, { value: 'encrypted-cloud', label: copy.cloud }], current.journalStorage);

  function applyPrivacy() {
    const limited = age.select.value !== 'adult';
    visibility.select.disabled = limited;
    friends.select.disabled = limited;
    community.input.disabled = limited;
    if (limited) {
      visibility.select.value = 'private';
      friends.select.value = 'none';
      community.input.checked = false;
    }
  }
  age.select.addEventListener('change', applyPrivacy);
  applyPrivacy();

  if (mode !== 'settings') {
    form.append(panel(copy.profile, [display.root, saint.root, church.root]),
      panel(copy.privacy, [age.root, visibility.root, friends.root, element('p', 'fi-muted', copy.ageHelp)]));
  }
  if (mode !== 'profile') {
    form.append(panel(copy.language, [language.root, bible.root, goalGroup]),
      panel(shellCopy.appearance, [appearance.root, contrast.root, motion.root]),
      panel(copy.notifications, [reminder.root, community.root]));
  }
  if (mode === 'settings') form.append(panel(copy.journalPrivacy, [journal.root, element('p', 'fi-muted', copy.journalHelp)]));

  const actions = submitForm(form, mode === 'onboarding' ? copy.finish : copy.save, status, copy, locale, async () => {
    const settings: AccountSettings = {
      ...current,
      ...(mode !== 'settings' && { displayName: display.input.value, patronSaint: saint.input.value, homeChurch: church.input.value,
        ageBand: age.select.value as AccountSettings['ageBand'], visibility: visibility.select.value as AccountSettings['visibility'],
        friendRequests: friends.select.value as AccountSettings['friendRequests'] }),
      ...(mode !== 'profile' && { language: language.select.value as Locale, translation: (bible.select.value || null) as AccountSettings['translation'],
        spiritualInterests: goals.filter(({ input }) => input.checked).map(({ value }) => value),
        appearance: { theme: appearance.select.value as AccountSettings['appearance']['theme'], highContrast: contrast.input.checked, reducedMotion: motion.input.checked },
        notifications: { reminders: reminder.input.checked, community: community.input.checked } }),
      ...(mode === 'settings' && { journalStorage: journal.select.value as AccountSettings['journalStorage'] }),
    };
    await request('/account', 'PUT', { settings, completeOnboarding: mode === 'onboarding' });
    saveLocalAppearance(settings);
    if (mode === 'onboarding') location.assign(accountUrl(destination, settings.language));
    else location.assign(accountUrl(`${location.pathname}?saved=1`, settings.language));
  });

  if (mode === 'onboarding') {
    const skip = button(copy.skip, { variant: 'quiet' });
    skip.addEventListener('click', () => {
      skip.disabled = true;
      void request('/account/onboarding/skip', 'POST', { language: locale }).then(() => location.assign(accountUrl(destination, locale)),
        (error: unknown) => showError(status, error, copy, locale)).finally(() => { skip.disabled = false; });
    });
    actions.append(skip);
  }
  if (new URLSearchParams(location.search).get('saved') === '1') status.append(notice({ tone: 'success', title: copy.saved }));
  const root = element('div', 'fi-stack');
  root.append(title, form);
  return root;
}

export function photoPanel(locale: Locale, hasPhoto: boolean) {
  const copy = accountCopy[locale];
  const field = element('label', 'fi-field');
  const file = element('input', 'fi-input');
  file.type = 'file';
  file.required = true;
  file.accept = 'image/jpeg,image/png,image/webp';
  const label = element('span', 'fi-label', copy.photo);
  field.append(label, file, element('span', 'fi-field-help', copy.photoHint));
  const status = feedback();
  const form = element('form', 'fi-stack');
  form.append(field);
  submitForm(form, copy.upload, status, copy, locale, async () => {
    const selected = file.files?.[0];
    if (!selected || selected.size > 256 * 1024) throw new RequestError(400, 'INVALID_PHOTO');
    const encoded = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
      reader.readAsDataURL(selected);
    });
    await request('/account/photo', 'PUT', { photo: encoded });
    location.reload();
  });
  const nodes: HTMLElement[] = [];
  if (hasPhoto) {
    const image = element('img', 'account-avatar');
    image.src = '/api/v1/account/photo';
    image.alt = copy.photo;
    image.width = 96;
    image.height = 96;
    const remove = button(copy.removePhoto, { variant: 'quiet' });
    remove.addEventListener('click', () => {
      remove.disabled = true;
      void request('/account/photo', 'DELETE').then(() => location.reload(), (error: unknown) => showError(status, error, copy, locale))
        .finally(() => { remove.disabled = false; });
    });
    nodes.push(image, remove);
  }
  return panel(copy.photo, [...nodes, form]);
}
