import type { Messages } from '../i18n/messages.ts';
import { loadPreference, savePreference } from '../preferences.ts';
import { checkbox, selectField } from './controls.ts';
import { element } from './dom.ts';
import { dialog } from './overlays.ts';

const appearancePreference = 'faith-it.appearance.v1';
const themes = ['auto', 'light', 'dark'] as const;
type Theme = typeof themes[number];

function themeFrom(value: string | undefined): Theme {
  return value === 'light' || value === 'dark' ? value : 'auto';
}

export function installAppearance(trigger: HTMLButtonElement, text: Messages) {
  const [mode, highContrast, reduceMotion] = loadPreference(appearancePreference)?.split(':') ?? [];
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const contrast = matchMedia('(prefers-contrast: more)');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  const theme = selectField(text.theme, themes.map((value) => ({ value, label: text[value] })), themeFrom(mode));
  const contrastSetting = checkbox(text.contrast, highContrast === '1');
  const motionSetting = checkbox(text.motion, reduceMotion === '1');
  const fields = element('div', 'fi-stack');
  fields.append(theme.root, contrastSetting.root, motionSetting.root, element('p', 'fi-muted', text.deviceSettings));

  function apply() {
    const selected = themeFrom(theme.select.value);
    const effective = selected === 'auto' ? (dark.matches ? 'dark' : 'light') : selected;
    const root = document.documentElement;
    root.dataset.appearance = selected;
    root.dataset.theme = effective;
    root.dataset.contrast = contrastSetting.input.checked || contrast.matches ? 'high' : 'standard';
    root.dataset.motion = motionSetting.input.checked || motion.matches ? 'reduced' : 'standard';
    const canvas = getComputedStyle(root).getPropertyValue('--canvas').trim();
    if (canvas) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', canvas);
  }

  fields.addEventListener('change', () => {
    savePreference(appearancePreference, `${themeFrom(theme.select.value)}:${Number(contrastSetting.input.checked)}:${Number(motionSetting.input.checked)}`);
    apply();
  });
  for (const device of [dark, contrast, motion]) device.addEventListener('change', apply);
  apply();

  const settings = dialog(text.appearance, text.close, [fields]);
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.addEventListener('click', () => settings.open(trigger));
  document.body.append(settings.node);
}
