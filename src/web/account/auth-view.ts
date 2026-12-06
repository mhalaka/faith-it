import { browserSupportsWebAuthn, startAuthentication, type PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser';
import { safeAppDestination } from '../../shared/shell.ts';
import type { socialProviders } from '../../shared/account.ts';
import { button, textField } from '../design-system/controls.ts';
import { element } from '../design-system/dom.ts';
import { notice } from '../design-system/surfaces.ts';
import type { Locale } from '../i18n/locales.ts';
import { request, RequestError } from './api.ts';
import { accountCopy, type AccountCopy } from './copy.ts';
import { completeLogout, forgetOffline } from './offline.ts';
import { accountUrl, feedback, link, panel, showError, submitForm } from './ui.ts';

type Provider = typeof socialProviders[number];
type Options = { configured: boolean; passkeys: boolean; providers: Provider[] };
export type AuthState = 'full' | 'mfa' | 'recovery' | 'deletion' | 'anonymous';
const providerNames: Record<Provider, string> = { google: 'Google', apple: 'Apple', azure: 'Microsoft' };

function authUrl(view: string, locale: Locale, next: string | null) {
  return accountUrl(`/auth?view=${view}${next ? `&next=${encodeURIComponent(next)}` : ''}`, locale);
}

export function enter(state: AuthState, locale: Locale, requested = new URLSearchParams(location.search).get('next')) {
  const next = safeAppDestination(requested);
  void forgetOffline().finally(() => {
    if (state === 'full') location.assign(accountUrl(next ?? '/app', locale));
    else location.assign(authUrl(state === 'anonymous' ? 'login' : state, locale, next));
  });
}

export async function deleteAccount(locale: Locale) {
  try {
    await request('/account/delete', 'POST', { confirm: true });
    await forgetOffline();
    completeLogout();
    location.replace(accountUrl('/auth?view=deleted', locale));
  } catch (error) {
    if (error instanceof RequestError && error.code === 'DELETION_PENDING') {
      await forgetOffline();
      if (new URLSearchParams(location.search).get('view') !== 'deletion') {
        enter('deletion', locale);
        return;
      }
    }
    throw error;
  }
}

function passwordInput(copy: AccountCopy, fresh: boolean) {
  const field = textField({ label: fresh ? copy.newPassword : copy.password, name: 'password', required: true, hint: fresh ? copy.passwordHint : undefined });
  field.input.type = 'password';
  field.input.autocomplete = fresh ? 'new-password' : 'current-password';
  field.input.maxLength = 72;
  if (fresh) field.input.minLength = 12;
  return field;
}

export async function showAuth(main: HTMLElement, locale: Locale) {
  const copy = accountCopy[locale];
  const query = new URLSearchParams(location.search);
  const view = query.get('view') ?? 'login';
  const next = safeAppDestination(query.get('next'));
  main.classList.add('account-screen', 'account-narrow');
  main.replaceChildren(element('p', 'fi-muted', copy.loading));

  const options = await request<Options>('/auth/options').catch(() => ({ configured: false, passkeys: false, providers: [] as Provider[] }));
  const home = link(copy.back, accountUrl('/', locale));
  if (!options.configured) {
    main.replaceChildren(panel(copy.login, [notice({ tone: 'warning', title: copy.noIdentity }), home], 'h1'));
    return;
  }
  if (view === 'deletion' || view === 'login') {
    const session = await request<{ state: AuthState }>('/auth/session').catch(() => null);
    if (session?.state === 'deletion' || view === 'deletion') {
      const retry = button(copy.retryDelete, { variant: 'danger' });
      const status = feedback();
      retry.addEventListener('click', () => {
        retry.disabled = true;
        void deleteAccount(locale).catch((error: unknown) => showError(status, error, copy, locale)).finally(() => { retry.disabled = false; });
      });
      main.replaceChildren(panel(copy.deleteAccount, [notice({ tone: 'warning', title: copy.deletionPending }), retry, status, home], 'h1'));
      return;
    }
  }

  const form = element('form', 'fi-stack');
  const status = feedback();
  if (view === 'mfa') {
    const code = textField({ label: copy.code, name: 'code', required: true });
    code.input.inputMode = 'numeric';
    code.input.autocomplete = 'one-time-code';
    code.input.pattern = '[0-9]{6}';
    code.input.dir = 'ltr';
    form.append(code.root);
    submitForm(form, copy.verify, status, copy, locale, async () => {
      enter((await request<{ state: AuthState }>('/auth/mfa', 'POST', { code: code.input.value })).state, locale);
    });
    main.replaceChildren(panel(copy.totp, [form, link(copy.login, authUrl('login', locale, next))], 'h1'));
    return;
  }
  if (view === 'recovery') {
    const field = passwordInput(copy, true);
    form.append(field.root);
    submitForm(form, copy.save, status, copy, locale, async () => {
      await request('/auth/password', 'POST', { password: field.input.value });
      await forgetOffline();
      location.assign(`${authUrl('login', locale, next)}&notice=updated`);
    });
    main.replaceChildren(panel(copy.recovery, [form, home], 'h1'));
    return;
  }

  const mode = view === 'register' ? 'register' : view === 'magic' ? 'magic' : view === 'forgot' ? 'recovery' : 'login';
  const address = textField({ label: copy.email, name: 'email', type: 'email', required: true });
  address.input.autocomplete = 'email';
  address.input.dir = 'ltr';
  form.append(address.root);
  const password = mode === 'register' || mode === 'login' ? passwordInput(copy, mode === 'register') : null;
  if (password) form.append(password.root);
  submitForm(form, password ? copy[mode] : copy.sendLink, status, copy, locale, async () => {
    const data = { email: address.input.value, locale, next: next ?? undefined, password: password?.input.value };
    if (mode === 'login') {
      enter((await request<{ state: AuthState }>('/auth/login', 'POST', data)).state, locale);
    } else {
      await request(`/auth/${mode}`, 'POST', data);
      status.replaceChildren(notice({ tone: 'info', title: copy.checkEmail }));
    }
  });

  const alternatives = element('div', 'account-actions');
  if (mode === 'login') {
    alternatives.append(link(copy.register, authUrl('register', locale, next)),
      link(copy.recovery, authUrl('forgot', locale, next)), link(copy.magic, authUrl('magic', locale, next)));
    for (const provider of options.providers) {
      const trigger = button(providerNames[provider]);
      trigger.addEventListener('click', () => {
        trigger.disabled = true;
        void request<{ url: string }>('/auth/oauth', 'POST', { provider, locale, next: next ?? undefined })
          .then(({ url }) => location.assign(url), (error: unknown) => showError(status, error, copy, locale))
          .finally(() => { trigger.disabled = false; });
      });
      alternatives.append(trigger);
    }
    if (options.passkeys && browserSupportsWebAuthn()) {
      const trigger = button(copy.passkey);
      trigger.addEventListener('click', () => {
        trigger.disabled = true;
        void (async () => {
          const { challenge_id, options } = await request<{ challenge_id: string; options: PublicKeyCredentialRequestOptionsJSON }>('/auth/passkey/start', 'POST');
          const credential = await startAuthentication({ optionsJSON: options });
          enter((await request<{ state: AuthState }>('/auth/passkey/verify', 'POST', { challengeId: challenge_id, credential })).state, locale);
        })().catch((error: unknown) => showError(status, error instanceof RequestError ? error : new RequestError(400, 'PASSKEY_FAILED'), copy, locale))
          .finally(() => { trigger.disabled = false; });
      });
      alternatives.append(trigger);
    }
  } else {
    alternatives.append(link(copy.login, authUrl('login', locale, next)));
  }
  const alert = view === 'link-error' ? notice({ tone: 'error', title: copy.linkError }) :
    view === 'deleted' ? notice({ tone: 'success', title: copy.deleted }) :
    query.get('notice') === 'updated' ? notice({ tone: 'success', title: copy.saved }) : null;
  const heading = mode === 'login' ? copy.login : mode === 'register' ? copy.register : mode === 'magic' ? copy.magic : copy.recovery;
  main.replaceChildren(panel(heading, [...(alert ? [alert] : []), form, alternatives, home], 'h1'));
}
