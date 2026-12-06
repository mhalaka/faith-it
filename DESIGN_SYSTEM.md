# Midnight & Gold design system

Faith It uses a restrained Coptic Orthodox visual identity, a shared semantic palette, and native HTML controls enhanced by small, reusable TypeScript modules. The landing page uses the wordmark, navigation, appearance dialog and status styles in production. The component gallery is part of the Vite development server.

## Brand, color and layout

| Brand token | Value | Use |
| --- | --- | --- |
| Midnight | `#172435` | Wordmark tile, emblem and dark surface |
| Gold | `#C6A76A` | Cross artwork, primary action fill and decorative rules |
| Ivory | `#F7F6F2` | Light canvas and dark primary text |
| Slate | `#8090A2` | Brand neutral and dark control border |
| Dark surface | `#243448` | Elevated or muted surface in dark mode |

Use semantic tokens for UI colors. `--canvas`, `--surface` and `--surface-muted` layer the page. `--text`, `--text-muted` and `--accent-text` carry content on those surfaces. `--border` is decorative. `--control-border` and `--focus` indicate interaction. Pair `--primary` with `--on-primary` and pick the corresponding text and background tokens for information, success, warning and errors. The light palette uses a darker Gold-derived text color for readable accents on Ivory. Its dark equivalent uses lighter gold. High-contrast variants provide their own text, borders, focus and feedback colors. [Token definitions](src/web/design-system/tokens.css)

Use the shared spacing scale and the 10, 16 and 24 pixel corner radii. Standard touch targets are at least `44px`. Layouts start at a single-column mobile baseline, expand at `48rem`, and use wider spacing and type at `70rem`. The document direction controls inline spacing, borders, alignment and navigation order. Use `[data-directional]` on icons that express inline movement so their meaning mirrors in RTL. [Components stylesheet](src/web/design-system/components.css)

The original Faith It wordmark pairs the English name with a compact gold cross. The cross and four corner diamonds also appear in the landing emblem and the 192 and 512 pixel app icons. The 512 pixel icon includes a solid Midnight background and keeps the central mark inside the maskable safe area. [Cross artwork](src/web/public/icons/cross.svg) · [App manifest](src/web/public/manifest.webmanifest)

## Typography and language

| Context | Typeface |
| --- | --- |
| Latin interface, controls and navigation | Inter |
| Arabic interface | Noto Sans Arabic with Inter as a Latin fallback |
| Latin reading and editorial headings | Source Serif 4 |
| Arabic reading | Noto Naskh Arabic |
| Coptic reading | Noto Sans Coptic |

Fonts are self-hosted WOFF2 files. Their copyright and license notices ship with the app. The reader uses explicit content language and direction, independent of the interface language, and supports small, standard and large text plus standard or relaxed spacing. [Font licenses](src/web/public/fonts/LICENSES.txt) · [Reading component](src/web/design-system/reading.ts)

English, French and Arabic catalogs are keyed and type-checked against their English baseline. Locale resolution uses a supported `lang` URL parameter, then a stored selection, then the browser languages, with English as the fallback. Set `lang` and `dir` on the document and again on content in a different language. Use `localeFormatters()` for numbers, percentages, dates and plurals. Coptic is a reading language with left-to-right text. Use `dir="auto"` or `bdi` for independent mixed-direction data such as user-entered labels, symbols and identifiers. [Locale utilities](src/web/i18n/locales.ts) · [Public translations](src/web/i18n/messages.ts)

## Components and interaction

| Module | Reusable components |
| --- | --- |
| `controls.ts` | Primary, secondary, quiet and danger buttons, icon buttons, labeled text/select inputs, checkboxes and associated validation messages |
| `overlays.ts` | Native modal dialog with focus return, keyboard action menu, and tooltip with focus, hover and Escape dismissal |
| `navigation.ts` | Semantic link navigation and tab panels with roving focus, Home and End, and direction-aware arrow keys |
| `surfaces.ts` | Cards, lists, status notifications, skeletons, native progress indicators, empty states and error states |
| `reading.ts` | Language-aware reading blocks with adjustable size and spacing |
| `icons.ts` | Shared outline icons hidden from assistive technology when their label is provided by the control |

Use a visible label for inputs and meaningful accessible names on icon-only controls. Retain native focus indicators or the shared focus token. Use `aria-describedby` for field help and errors, a polite live region for routine updates, and alerts for urgent messages. Keep state text, so color alone never has to convey success, error or selection. Dialogs start with focus inside and restore it when dismissed. Menus support arrow keys, Home, End, typeahead and Escape. Tooltips accompany a named trigger and allow access by hover and keyboard.

Appearance defaults to Automatic and follows the operating-system color scheme. Light and Dark are explicit overrides. High contrast and reduced motion respect both the user's toggles and device preferences. Forced-colors mode uses system focus and border colors. Appearance and reading settings persist on the current browser. [Appearance settings](src/web/design-system/appearance.ts)

## Development gallery and validation

Run `npm run dev:web` and open `/design-system` on the Vite URL. Use the Language and Appearance controls to examine the same interactive samples across locales and palettes. The production build excludes the gallery code and returns `404` for the path.

Validation covers four palettes with 20 semantic contrast pairs per palette, axe checks, keyboard focus, form feedback, menu and tab behavior, reading script loading, and RTL layouts at 320, 768 and 1440 pixels. The public shell is also verified with an installed service worker while offline. [Testing](TESTING.md)

## Authenticated shell patterns

The signed-in header groups profile, settings and language behind one account control. Four shortcuts surround the fixed circular More control at mobile and tablet widths. Navigation shifts to a rail at `58rem` and widens to a labeled sidebar at `76rem`. The dashboard becomes a two-column grid at `42rem`. Positioning follows logical direction so Arabic mirrors the shortcut order and rail.

The floating More panel uses a native dialog with Escape and focus restoration. Dashboard reorder controls offer both drag-and-drop and labeled move buttons with an announced position. CSS transitions respect the existing reduced-motion token. On in-app navigation, focus moves to the new heading or the search field. [Shell styles](src/web/shell/shell.css) · [Testing](TESTING.md)
