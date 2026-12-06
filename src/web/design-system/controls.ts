import { componentId, element } from './dom.ts';
import { icon, type IconName } from './icons.ts';

type ButtonOptions = {
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
  icon?: IconName;
  iconOnly?: boolean;
  type?: 'button' | 'submit';
};

export function button(label: string, options: ButtonOptions = {}) {
  const node = element('button', 'fi-button');
  node.type = options.type ?? 'button';
  node.dataset.variant = options.variant ?? 'secondary';
  if (options.icon) node.append(icon(options.icon));
  if (options.iconOnly) {
    node.dataset.iconOnly = '';
    node.setAttribute('aria-label', label);
  } else {
    node.append(element('span', '', label));
  }
  return node;
}

export function textField(options: { label: string; name: string; hint?: string; type?: 'text' | 'email' | 'search'; required?: boolean }) {
  const root = element('div', 'fi-field');
  const label = element('label', 'fi-label', options.label);
  const input = element('input', 'fi-input');
  input.id = componentId('field');
  input.type = options.type ?? 'text';
  input.name = options.name;
  input.required = options.required ?? false;
  label.htmlFor = input.id;
  const help = element('p', 'fi-field-help', options.hint);
  help.id = `${input.id}-help`;
  const error = element('p', 'fi-field-error');
  error.id = `${input.id}-error`;
  error.hidden = true;
  error.setAttribute('aria-live', 'polite');
  root.append(label, input);
  if (options.hint) {
    root.append(help);
    input.setAttribute('aria-describedby', help.id);
  }
  root.append(error);
  return {
    root, input,
    setError(message?: string) {
      error.textContent = message ?? '';
      error.hidden = !message;
      if (message) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
      const describedBy = [options.hint ? help.id : '', message ? error.id : ''].filter(Boolean).join(' ');
      if (describedBy) input.setAttribute('aria-describedby', describedBy);
      else input.removeAttribute('aria-describedby');
    },
  };
}

export function selectField<Value extends string>(labelText: string, options: readonly { value: Value; label: string }[], active: Value) {
  const root = element('label', 'fi-field');
  const select = element('select', 'fi-input');
  for (const item of options) {
    const option = element('option', '', item.label);
    option.value = item.value;
    select.append(option);
  }
  select.value = active;
  root.append(element('span', 'fi-label', labelText), select);
  return { root, select };
}

export function checkbox(labelText: string, checked: boolean) {
  const root = element('label', 'fi-checkbox');
  const input = element('input');
  input.type = 'checkbox';
  input.checked = checked;
  root.append(input, element('span', '', labelText));
  return { root, input };
}
