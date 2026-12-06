import type { Account } from '../../shared/account.ts';
import type { PublishedContent, ShellData, Widget } from '../../shared/shell.ts';
import { accountCopy } from '../account/copy.ts';
import { accountUrl, link } from '../account/ui.ts';
import { element } from '../design-system/dom.ts';
import { icon, type IconName } from '../design-system/icons.ts';
import { progress } from '../design-system/surfaces.ts';
import type { Locale } from '../i18n/locales.ts';
import { shellCopy } from './copy.ts';

const widgetIcons: Record<Exclude<Widget, 'greeting'>, IconName> = {
  streak: 'flame', verse: 'book', dates: 'calendar', observance: 'prayer', goals: 'target', saint: 'star',
};

export function localDay() {
  const local = new Date();
  return [local.getFullYear(), local.getMonth() + 1, local.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
}

function datePair(day: string, locale: Locale) {
  const today = new Date(`${day}T12:00:00Z`);
  const format = (calendar: string) => new Intl.DateTimeFormat(locale, { calendar, timeZone: 'UTC',
    weekday: calendar === 'gregory' ? 'long' : undefined, year: 'numeric', month: 'long', day: 'numeric',
  }).format(today);
  return { gregorian: format('gregory'), copticDate: format('coptic') };
}

export function goalDetails(data: ShellData, account: Account, locale: Locale) {
  const copy = shellCopy(locale);
  const root = element('div', 'fi-stack');
  const format = new Intl.NumberFormat(locale);
  if (data.goals.length) {
    const list = element('ul', 'shell-goals');
    for (const goal of data.goals) {
      const item = element('li');
      item.dir = 'auto';
      item.append(progress(goal.title, Math.min(goal.completed, goal.target), goal.target,
        `${format.format(goal.completed)} / ${format.format(goal.target)}`));
      list.append(item);
    }
    root.append(list);
  } else root.append(element('p', 'fi-muted', copy.label('noGoals')));
  if (account.settings.spiritualInterests.length) {
    const heading = element('small', 'shell-caption', copy.label('interests'));
    const tags = element('ul', 'shell-chips');
    for (const interest of account.settings.spiritualInterests) tags.append(element('li', '', accountCopy[locale][interest]));
    root.append(heading, tags);
  }
  return root;
}

export function streakDetails(data: ShellData, locale: Locale) {
  const copy = shellCopy(locale);
  if (data.streak === null) return element('p', 'fi-muted', copy.label('noStreak'));
  const amount = element('p', 'shell-streak-count');
  amount.append(element('strong', '', new Intl.NumberFormat(locale).format(data.streak)), element('span', '', copy.label('days')));
  return amount;
}

export function attribution(content: PublishedContent) {
  const line = element('p', 'shell-attribution', [content.source_locator, content.edition, content.attribution].join(' · '));
  line.dir = 'auto';
  return line;
}

export function dashboard(account: Account, data: ShellData, locale: Locale, day: string) {
  const copy = shellCopy(locale);
  const text = accountCopy[locale];
  const root = element('div', 'shell-home');
  const grid = element('div', 'shell-widgets');
  const dates = datePair(day, locale);
  const first = data.dashboard.find((item) => item.visible);
  const hasGreeting = data.dashboard.some((item) => item.key === 'greeting' && item.visible);
  const startsWithGreeting = first?.key === 'greeting';
  if (!startsWithGreeting) root.append(element('h1', hasGreeting ? 'fi-sr-only' : 'shell-title', text.home));
  const edit = link(copy.label('customize'), accountUrl('/app/customize', locale));
  edit.prepend(icon('sliders'));
  root.append(edit);

  for (const { key, visible } of data.dashboard) {
    if (!visible) continue;
    if (key === 'greeting') {
      const hero = element('div', 'shell-hero');
      hero.dataset.widget = key;
      const intro = element('div');
      intro.append(element(startsWithGreeting ? 'h1' : 'h2', 'shell-greeting', text.welcome));
      if (account.settings.displayName) {
        const name = element('p', 'shell-hero-name', account.settings.displayName);
        name.dir = 'auto';
        intro.append(name);
      }
      const ornament = element('div', 'shell-ornament');
      ornament.setAttribute('aria-hidden', 'true');
      const cross = element('img');
      cross.src = '/icons/cross.svg';
      cross.alt = '';
      ornament.append(cross);
      hero.append(intro, ornament);
      grid.append(hero);
      continue;
    }
    const tile = element('section', 'fi-card shell-widget');
    tile.dataset.widget = key;
    const heading = element('h2');
    heading.append(icon(widgetIcons[key]), element('span', '', copy.widget(key)));
    tile.append(heading);
    if (key === 'streak') {
      tile.append(streakDetails(data, locale), link(copy.feature('streak'), accountUrl('/app/streak', locale)));
    } else if (key === 'goals') {
      tile.append(goalDetails(data, account, locale), link(copy.label('editInterests'), accountUrl('/app/settings', locale)));
    } else if (key === 'dates') {
      const list = element('dl', 'shell-dates');
      for (const calendar of ['gregorian', 'copticDate'] as const) {
        const date = element('time', '', dates[calendar]);
        date.dateTime = day;
        const term = element('div');
        const definition = element('dd');
        definition.append(date);
        term.append(element('dt', 'shell-caption', copy.label(calendar)), definition);
        list.append(term);
      }
      tile.append(list);
    } else {
      const content = data.daily[key];
      if (content) {
        const body = element(key === 'verse' ? 'blockquote' : 'p', 'shell-widget-text', content.body);
        body.dir = 'auto';
        const kind = { verse: 'bible/daily-verse', observance: 'calendar/daily-observance', saint: 'saint/saint-of-the-day' }[key];
        tile.append(element('strong', '', content.title), body, attribution(content),
          link(copy.label('read'), accountUrl(`/app/content/${kind}-${day}`, locale)));
      } else tile.append(element('p', 'fi-muted', copy.label('noContent')));
      if (key === 'observance') {
        const related = element('div', 'shell-related');
        for (const item of ['katameros', 'fasting', 'prayer', 'liturgical-resources'] as const) {
          related.append(link(copy.menuFeature(item), accountUrl(`/app/${item}`, locale)));
        }
        tile.append(related);
      }
    }
    grid.append(tile);
  }
  root.append(grid);
  return root;
}
