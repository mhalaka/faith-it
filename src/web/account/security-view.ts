import { browserSupportsWebAuthn, startRegistration, type PublicKeyCredentialCreationOptionsJSON } from '@simplewebauthn/browser';
import { button, textField } from '../design-system/controls.ts';
import { element } from '../design-system/dom.ts';
import { dialog } from '../design-system/overlays.ts';
import { localeFormatters, type Locale } from '../i18n/locales.ts';
import { messages } from '../i18n/messages.ts';
import { request, RequestError } from './api.ts';
import { deleteAccount } from './auth-view.ts';
import { accountCopy } from './copy.ts';
import { feedback, link, panel, showError, submitForm } from './ui.ts';

type Device = { id: string; label: string; lastSeenAt: string; current: boolean };
type Security = { factors: { id: string; name: string }[]; passkeys: { id: string; name: string }[]; passkeysEnabled: boolean };

export function securityPanels(locale: Locale, canDelete: boolean) {
  const copy = accountCopy[locale];
  const status = feedback();
  const security = element('div', 'fi-stack');
  const devices = element('ul', 'fi-list');
  const deviceStatus = feedback();
  const personal = [link(copy.exportData, '/api/v1/account/export')];
  const personalPanel = panel(copy.privacy, personal);
  const securityPanel = panel(copy.security, [security, status]);

  function action(label: string, target: HTMLElement, work: (trigger: HTMLButtonElement) => Promise<unknown>, destructive = false) {
    const trigger = button(label, { variant: destructive ? 'danger' : 'secondary' });
    trigger.addEventListener('click', () => {
      trigger.disabled = true;
      target.textContent = copy.loading;
      void work(trigger).then(() => target.replaceChildren(), (error: unknown) => showError(target, error, copy, locale))
        .finally(() => { trigger.disabled = false; });
    });
    return trigger;
  }

  function row(name: string, caption: string | undefined, control?: HTMLElement) {
    const line = element('li', 'account-device');
    const description = element('div');
    description.append(element('strong', '', name));
    if (caption) description.append(element('p', 'fi-muted', caption));
    line.append(description);
    if (control) line.append(control);
    return line;
  }

  async function loadDevices() {
    const records = await request<Device[]>('/account/devices');
    const date = localeFormatters(locale).date;
    devices.replaceChildren(...records.map((device) => row(device.label,
      device.current ? copy.currentDevice : `${copy.lastSeen} · ${date(new Date(device.lastSeenAt))}`,
      device.current ? undefined : action(copy.revoke, deviceStatus, async () => {
        await request(`/account/devices/${device.id}`, 'DELETE');
        await loadDevices();
      }))));
  }

  async function loadSecurity() {
    const data = await request<Security>('/account/security');
    const list = element('ul', 'fi-list');
    for (const factor of data.factors) {
      list.append(row(copy.totp, factor.name, action(copy.remove, status, async () => {
        await request(`/account/mfa/${factor.id}`, 'DELETE');
        await loadSecurity();
      })));
    }
    for (const passkey of data.passkeys) {
      list.append(row(copy.passkey, passkey.name, action(copy.remove, status, async () => {
        await request(`/account/passkey/${passkey.id}`, 'DELETE');
        await loadSecurity();
      })));
    }
    security.replaceChildren(list);
    if (!data.factors.length) {
      security.append(action(copy.addTotp, status, async () => {
        const result = await request<{ factorId: string; secret: string }>('/account/mfa/start', 'POST');
        const input = textField({ label: copy.code, name: 'code', required: true });
        input.input.inputMode = 'numeric';
        input.input.pattern = '[0-9]{6}';
        input.input.autocomplete = 'one-time-code';
        input.input.dir = 'ltr';
        const clue = element('code', 'account-setup-key', result.secret);
        clue.dir = 'ltr';
        const form = element('form', 'fi-stack');
        form.append(element('p', '', copy.totpKey), clue, input.root);
        const verification = feedback();
        submitForm(form, copy.verify, verification, copy, locale, async () => {
          await request('/account/mfa/verify', 'POST', { factorId: result.factorId, code: input.input.value });
          await loadSecurity();
          await loadDevices();
        });
        security.replaceChildren(form);
        input.input.focus();
      }));
    }
    if (data.passkeysEnabled && browserSupportsWebAuthn()) {
      security.append(action(copy.addPasskey, status, async () => {
        const result = await request<{ challenge_id: string; options: PublicKeyCredentialCreationOptionsJSON }>('/account/passkey/start', 'POST');
        const credential = await startRegistration({ optionsJSON: result.options }).catch(() => { throw new RequestError(400, 'PASSKEY_FAILED'); });
        await request('/account/passkey/verify', 'POST', { challengeId: result.challenge_id, credential });
        await loadSecurity();
      }));
    }
  }

  if (canDelete) {
    const confirm = button(copy.deleteConfirm, { variant: 'danger' });
    const confirmation = feedback();
    const modal = dialog(copy.deleteAccount, messages[locale].close, [element('p', '', copy.deleteWarning), confirm, confirmation]);
    const open = button(copy.deleteAccount, { variant: 'danger' });
    open.setAttribute('aria-haspopup', 'dialog');
    open.addEventListener('click', () => modal.open(open));
    confirm.addEventListener('click', () => {
      confirm.disabled = true;
      void deleteAccount(locale).catch((error: unknown) => showError(confirmation, error, copy, locale))
        .finally(() => { confirm.disabled = false; });
    });
    document.body.append(modal.node);
    personalPanel.append(open);
  }
  void loadDevices().catch((error: unknown) => showError(deviceStatus, error, copy, locale));
  void loadSecurity().catch((error: unknown) => showError(status, error, copy, locale));
  return [securityPanel, panel(copy.devices, [devices, deviceStatus]), personalPanel];
}
