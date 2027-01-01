<div align="center">

# core-ui

**The shared React foundation for La Fabrique web apps.**
Theme, components and OpenID Connect sign-in — shipped as source, compiled by your app.

[![CI](https://github.com/la-fabrique/core-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/la-fabrique/core-ui/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/la-fabrique/core-ui)](https://github.com/la-fabrique/core-ui/releases)
[![Storybook](https://img.shields.io/badge/Storybook-online-ff4785?logo=storybook&logoColor=white)](https://la-fabrique.github.io/core-ui/)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)
![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white)

</div>

---

## Menu

- [Why core-ui](#why-core-ui)
- [Installation](#installation)
- [Quick start](#quick-start)
- [What's inside](#whats-inside)
- [Vite setup](#vite-setup)
- [Local development](#local-development)
- [Contributing](#contributing)
- [Release](#release)
- [License](#license)

## Why core-ui

- 🎨 **One look everywhere** — a single Tailwind CSS 4 theme with shadcn/ui variables, bundled fonts and a light / dark / system theme switch.
- 🧱 **Ready-made building blocks** — an app shell with a collapsible sidebar, breadcrumbs and user menu, plus 24 primitives built on Base UI.
- 🌍 **Any language** — the library ships no UI text: every label is a prop your app supplies in its own language (`texts` on `AppShell`; `confirmLabel` and `cancelLabel` on `ConfirmDialog`; `copyLabel` and `copiedLabel` on `CodeBlock`; `newTabLabel` on an external `TextLink`; `label` on `TableRowActions`; `label` and `closeLabel` on `Toaster`; `closeLabel` on `DialogContent` and `DialogFooter` from `core-ui/primitives/dialog`, and on `SheetContent` from `core-ui/primitives/sheet`; `sheetTitle`/`sheetDescription` on the `Sidebar` primitive from `core-ui/primitives/sidebar`, which `AppShell` fills from `texts.menuTitle` and `texts.menuDescription`).
- 🔐 **Sign-in in three lines** — OpenID Connect with authorization code + PKCE, silent token renewal, step-up (`acr_values`, `max_age`).
- ⚡ **Zero build step** — exports point to TypeScript sources: your bundler compiles and tree-shakes only what you import.
- 📦 **No registry** — install straight from a GitHub tag.

## Installation

```bash
npm install github:la-fabrique/core-ui#v0.8.0
```

Peer dependencies, pinned to exact versions: `react` and `react-dom` `19.3.1`, `@types/react` `19.3.0`. Install these same versions in your app.

## Quick start

Import the theme once, at the root of your app:

```ts
import 'core-ui/theme.css';
```

Wrap the app in a `ThemeProvider` for the light, dark and system themes, as in shadcn/ui. Without it, the page stays in the light theme.

```tsx
// src/main.tsx
import 'core-ui/theme.css';
import { ThemeProvider } from 'core-ui/ThemeProvider';
import { createRoot } from 'react-dom/client';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
    <ThemeProvider>
        <App />
    </ThemeProvider>
);
```

Then add the theme script, which makes a dark page dark from its first paint, before React starts. With Vite, a plugin puts it in `index.html`:

```ts
// vite.config.ts
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { themeScriptPlugin } from 'core-ui/vite';
import { defineConfig } from 'vite';

export default defineConfig({
    // Optional: themeScriptPlugin({ storageKey: 'theme', defaultTheme: 'system' }) (defaults).
    plugins: [react(), tailwindcss(), themeScriptPlugin()],
});
```

With another tool, `themeScript()` from `core-ui/theme-script` takes the same options and returns the script's text, to place inline in `<head>` through your HTML template or your framework's root layout:

```tsx
import { themeScript } from 'core-ui/theme-script';
import type { ReactNode } from 'react';

export function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                <script dangerouslySetInnerHTML={{ __html: themeScript() }} />
            </head>
            <body>{children}</body>
        </html>
    );
}
```

`suppressHydrationWarning` is needed when React renders `<html>` on the server: the script changes that element's attributes before hydration, which React would otherwise report as a mismatch. It covers `<html>` only, not its content.

Set `storageKey` and `defaultTheme` there only: `ThemeProvider` picks them up from the page. The script is inline: a Content Security Policy must allow it, by nonce or hash.

Wrap your screens in the shell:

```tsx
import { AppShell } from 'core-ui/AppShell';
import { Button } from 'core-ui/primitives/button';
import { HomeIcon, InboxIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { auth } from './auth'; // created below

export function Layout({ children }: { children: ReactNode }) {
    return (
        <AppShell
            title="My app"
            logo={<img src="/logo.svg" alt="" />}
            home={<a href="/" />}
            nav={[
                { label: 'Home', icon: <HomeIcon />, link: <a href="/" />, active: true },
                { label: 'Requests', icon: <InboxIcon />, link: <a href="/requests" />, badge: 3 },
            ]}
            crumbs={[{ label: 'Home' }]}
            headerEnd={<Button>New</Button>}
            user={{ name: 'Ada Lovelace', detail: 'ada@example.com' }}
            onLogout={() => auth.signOut()}
            // The shell's own texts, in your app's language: the library ships none.
            texts={{
                navigation: 'Navigation',
                otherApps: 'Other apps',
                logout: 'Sign out',
                breadcrumb: 'Breadcrumb',
                toggleMenu: 'Toggle menu',
                menuTitle: 'Menu',
                menuDescription: 'App navigation.',
                // Optional: shows the theme button at the end of the header, inside a ThemeProvider.
                theme: { toggle: 'Toggle theme', light: 'Light', dark: 'Dark', system: 'System' },
            }}
        >
            {children}
        </AppShell>
    );
}
```

With `texts.theme`, the theme button sits at the far right of the header, after `headerEnd`, at every screen size. An app without `AppShell` places a `ModeToggle` (`core-ui/ModeToggle`) itself.

Each `nav` item takes:

- `label` and `icon`;
- `link`: the element to render as the link (`<a>` or your router's link). Without it, the item is shown disabled (screen not available yet);
- `active`: marks the current screen;
- `badge`: a short text or number at the end of the item, such as a count.

`user` takes a `name`, whose initials make the avatar, and an optional `detail` shown under it (email, role).

Other `AppShell` props, all optional:

- `subtitle`: a second line under the title, in the sidebar header.
- `otherApps`: links to other apps (same items as `nav`, `badge` included), pinned to the bottom of the sidebar.
- `sidebar`: content rendered below the navigation; hidden when the sidebar is collapsed to icons.
- `content`: `flow` (default), the whole page scrolls with the window; `scroll`, the content area fills the height under the header and scrolls on its own while the header and sidebar stay put, with no height to compute in your app.
- `contentClassName`: classes for the content area, for screens that manage their own padding or height.

Wrap each screen in a `PageBody` (`core-ui/PageBody`) for the shell's vertical spacing between the heading and the sections; it fills at least the height under the header. With `content="scroll"`, for a screen that fits the height and scrolls inside one region (a chat), pass `className="min-h-0"` and give that region `min-h-0 flex-1 overflow-y-auto`.

Sign users in with any OpenID Connect provider:

```ts
// src/auth.ts
import { createOidcAuth } from 'core-ui/auth';

export const auth = createOidcAuth({
    authority: 'https://sso.example.com/realms/acme',
    clientId: 'my-app',
    homePath: '/',
    // Optional: scope: 'openid' (default), callbackPath: '/callback' (default).
});
```

Then start it before rendering the app, in place of the `main.tsx` above:

```tsx
// src/main.tsx
import 'core-ui/theme.css';
import { ThemeProvider } from 'core-ui/ThemeProvider';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { auth } from './auth';

// Completes the callback, resumes the session, or redirects to sign-in.
const user = await auth.start();
// null: the page is redirecting to sign-in and about to unload, render nothing.
if (user) {
    createRoot(document.getElementById('root')!).render(
        <ThemeProvider>
            <App />
        </ThemeProvider>
    );
}
```

On the authorization server, register for your client:

- `<origin>/callback` as a redirect URI (or `<origin>` + your `callbackPath`), where sign-in returns;
- `<origin>/` as a post-logout redirect URI, where `signOut()` returns.

`scope` defaults to `openid`: request more (`'openid profile email'`) if your app needs it. The session is kept in `sessionStorage`: it lasts as long as the tab, and each new tab goes through the sign-in redirect again (with no prompt while the provider session is still active).

Calling an API with the token, telling the user their session has ended, step-up before a sensitive action, token renewals and claims: see the [sign-in guide](docs/auth.md).

## What's inside

Detailed guides, with complete examples: [sign-in](docs/auth.md), [tables](docs/table.md), [file upload](docs/upload.md), [code highlighting](docs/highlight.md), [categorical colors](docs/category.md). To see and try the components, open the [online Storybook](https://la-fabrique.github.io/core-ui/).

| Import | Contents |
| --- | --- |
| `core-ui/theme.css` | Tailwind CSS 4 theme, shadcn/ui variables, Inter / Rajdhani / IBM Plex Mono fonts, light theme by default and dark theme under the `dark` class on `<html>`, `shimmer` utility for pending text, categorical palette of 6 colors with no meaning attached to tell entities apart (`text-category-1` … `text-category-6`, `bg-category-1-soft` … `bg-category-6-soft`) |
| `core-ui/auth` | `createOidcAuth` (`start`, `signIn`, `currentUser`, `fetch` with the user's token, `signOut`, `onUserLoaded`, `onSessionEnded`, `isSessionEnded`), `accessTokenClaims`. [Guide](docs/auth.md) |
| `core-ui/table` | `useTableState` (sort, search, filters, page, page size; controlled or not), `viewRows` to filter, sort and paginate in the browser, `includesChoice`, `matchesText`, `activeFilterCount`, `pageCountOf`. [Guide](docs/table.md) |
| `core-ui/upload` | `useFileUploads` (upload queue: concurrency, progress, cancel, retry, remove; you supply the `upload` function), `sendFile` (`fetch`-like, with upload progress; rejects with `SendFileError` on an HTTP error), `validateFiles` (`accept`, `maxSize`, `maxFiles`), `matchesAccept`, `formatFileSize` (decimal units by default, `{ base: 1024 }` for binary). [Guide](docs/upload.md) |
| `core-ui/highlight` | `highlight(code, { lang })`: lines of typed tokens (`keyword`, `string`, `property`…) to color, with no HTML string; `lang(name)` resolves an alias or extension (`yml`, `.sh`, `tsx`). Languages: JavaScript, TypeScript (no JSX), JSON, YAML, TOML, Markdown, shell, Python, Dockerfile, diff, plain text. Adapted from [sugar-high](https://github.com/huozhi/sugar-high) (MIT). [Guide](docs/highlight.md) |
| `core-ui/category` | `categoryClasses(index)`: the classes of the categorical color at an index, wrapping past `CATEGORY_COUNT`: `text` for a name on the page, `surface` for a soft background with its text (avatar, badge). Tells entities of one kind apart (the agents of a conversation); the name or initials must still say which one it is. [Guide](docs/category.md) |
| `core-ui/theme-script` | `themeScript({ storageKey, defaultTheme })`: text of the inline script that applies the theme before the first paint, by the same rules as `ThemeProvider`; for any build tool |
| `core-ui/vite` | `themeScriptPlugin({ storageKey, defaultTheme })`: Vite plugin adding that script to `index.html` |
| `core-ui/AppShell` | App shell: sidebar, breadcrumbs, header actions, user menu; its own texts through `texts`, where `theme` shows the theme button; `content="scroll"` for a content area that scrolls on its own under a fixed header |
| `core-ui/PageBody` | Root of a screen: stacks its heading and sections with the shell's spacing and fills at least the height under the header |
| `core-ui/PageHeading` | Page title with lead text and actions |
| `core-ui/SectionHeading` | Section title with lead text and actions, the section-level twin of `PageHeading`: `level` (`h2` by default, `h3`, `h4`, same look at every level), `id` set on the heading for `aria-labelledby` |
| `core-ui/Surface` | Content panel, with an optional accent; `title` and `lead` render a `SectionHeading` that labels the section through `aria-labelledby` |
| `core-ui/Feedback` | `ErrorAlert`, `Notice` (children, or `title` and `description` with a default icon per tone, overridable by `icon` or `icon={null}`, and an optional `action`), `Loading`, `EmptyState` (`title`, optional `icon`, `description` and `action`; `size`: `default` for a page, `sm` for a table or a card) |
| `core-ui/ConfirmDialog` | Confirmation before an irreversible action, with `role="alertdialog"`: `open`, `title`, `description`, `confirmLabel`, `cancelLabel`, `tone` (`default` or `destructive`), `pending` (disables both buttons and Escape while the action runs), `onConfirm`, `onCancel` (cancel button or Escape); focus starts on cancel |
| `core-ui/Toaster` | Toasts confirming or refusing an action out of the page flow: `Toaster` placed once around the app (`label` names the region, `closeLabel` the close buttons; optional `timeout`, 5000 ms by default, and `limit`, 3 by default), `useToast()` returning `toast({ tone, title, description, action, timeout })` and `close(id)`; tones `success`, `info` (polite, leave after the delay) and `error` (announced assertively, stays until closed); `action` is a `{ label, onClick }` button such as "Undo" that closes the toast |
| `core-ui/ToneBadge` | Status badge: `ok`, `warn`, `neutral`, `danger` |
| `core-ui/BadgeList` | Short labels or custom items on one line (`max`, 3 by default), the rest behind a `+N` button opening a panel with every badge; custom items use `itemKey`, `itemLabel`, optional `renderItem`, and `itemProps`; `variant`: `secondary` (default), `outline`, `default`, `success`, `warning`, `destructive`; `empty` text when there are none; `label` and `moreLabel` name the list and the button; fits a `DataTable` cell |
| `core-ui/DataTable` | Table toolbar and header: `SortableTableHead`, `TableToolbar`, `TableToolbarActions`, `TableSearch` (clear button, optional typing delay), `TableFilter` (multiple choice), `TablePagination`, `TableEmpty` (an `EmptyState` row spanning `colSpan` columns, for no row or no match), `TableSkeleton` (a `TableBody` of `rows` × `columns` skeletons under the real header while rows load, `aria-busy` with a `label` for screen readers), `TableRowActions` (a row's optional `primary` button, the other actions in a "⋯" menu named by `label`, such as "Actions for hr-support": `TableRowAction` with `onClick`, `TableRowActionLink` with `href` or `render`, `destructive` on either, `TableRowActionsSeparator`); for rows sorted and filtered in the browser or by the API |
| `core-ui/FileUpload` | `FileDropzone` (click, tap, keyboard or drag and drop; rejected files and folders reported with their reason; `stacked` or `inline`), `FileDropzoneIcon`, `FileDropzoneTitle`, `FileDropzoneDescription`, `FileUploadList`, `FileUploadItem` (preview, size, progress, message, actions), `FileChip` (compact tile from a name, type and size alone, for attachments: progress, actions, `render`), `FilePreview`, `FileProgress`; `FileUploadItem` and `FileChip` take a `sizeLabel` to word the size their own way |
| `core-ui/CodeBlock` | Code or a file's content: `code`, `title` (file name), `showLineNumbers`, `wrap` (soft wrap instead of horizontal scroll), copy button named by `copyLabel` and `copiedLabel`; `language` colors the code with `core-ui/highlight`, loaded in its own chunk on first use, so an app without `language` never downloads it |
| `core-ui/ScoreMeter` | A score or a share read at a glance (passed and failed examples): `value` and `max` read by screen readers with the app's `aria-valuetext`, `parts` (`{ value, tone }`, tones of `ToneBadge`) for the bar's breakdown, visible `label` and `valueLabel`; `size="sm"` fits a `DataTable` cell next to a `ToneBadge` |
| `core-ui/TextLink` | A link in running text with the theme's single look and a visible focus ring; `render` for a router's link; `external` opens a new tab (`target="_blank"`, `rel="noreferrer"`) with a trailing icon and a hidden `newTabLabel` for screen readers, required; `arrow` for a link that leads on |
| `core-ui/ThemeProvider` | `ThemeProvider` (`defaultTheme` and `storageKey`: those of the theme script by default, otherwise `system` and `theme`) sets the `dark` class on `<html>` from the user's choice, kept in `localStorage`, and follows the system setting under `system`; `useTheme()` returns `theme`, `resolvedTheme` and `setTheme` |
| `core-ui/ModeToggle` | Icon button (sun / moon) with a Light / Dark / System menu, inside a `ThemeProvider`; its texts through `texts` (`toggle`, `light`, `dark`, `system`) |
| `core-ui/StatTile` | Dashboard indicator: label, value, optional detail and icon; becomes a link with `render`; `loading` (the text read by screen readers) shows skeletons at the same size, `aria-busy` |
| `core-ui/primitives/*` | `alert`, `alert-dialog`, `avatar`, `badge`, `breadcrumb`, `button`, `card`, `collapsible`, `dialog`, `dropdown-menu`, `input`, `label`, `meter`, `native-select`, `popover`, `separator`, `sheet`, `sidebar`, `skeleton`, `table`, `tabs`, `textarea`, `toast`, `tooltip` |

## Vite setup

core-ui ships TypeScript sources, so your app needs a bundler that compiles `.tsx` — Vite works out of the box. Keep a single copy of React:

```ts
// vite.config.ts
import { defineConfig } from 'vite';

export default defineConfig({
    resolve: { dedupe: ['react', 'react-dom'] },
});
```

## Local development

Work on core-ui and see your changes live in an app:

1. Clone core-ui next to your app, so both folders share the same parent:

   ```bash
   # in the parent folder of your app
   git clone https://github.com/la-fabrique/core-ui.git
   cd core-ui && npm install
   ```

2. Link it from your app's folder:

   ```bash
   # in your app's folder, e.g. ../my-app
   npm link ../core-ui
   ```

When linked, let Vite serve the fonts from outside your project: `server: { fs: { allow: ['.', '../core-ui'] } }`.

Browse the components in the [online Storybook](https://la-fabrique.github.io/core-ui/), or run it locally (`storybook/`, a separate project that uses core-ui like an app does):

```bash
npm install                   # core-ui's own dependencies, used by the linked package
cd storybook && npm install
npm run storybook             # http://localhost:6006
```

Switch between the light and dark themes with the **Theme** button of the Storybook toolbar.

Check before pushing, with the same commands as the CI:

```bash
npm run typecheck             # library types
npm test                      # non-visual logic (table, upload, highlight, category, theme script), with node:test
(cd storybook && npm run typecheck && npm run build)   # stories, the way an app uses the library
```

These are the three checks of the `ci` workflow (`typecheck`, `test`, `storybook`), which runs on pull requests only. `main` only changes through a pull request, which needs them to pass. Each merge publishes the Storybook to GitHub Pages (`pages` workflow).

## Contributing

The process, the checks and the code conventions are in [CONTRIBUTING.md](CONTRIBUTING.md).

## Release

1. Bump `version` in `package.json`.
2. Push a matching tag:

   ```bash
   git tag v0.8.0 && git push origin v0.8.0
   ```

The `release` workflow checks the types, makes sure the tag matches the version, and publishes a GitHub release with the package archive.

What changed between two versions is in the notes of the [releases](https://github.com/la-fabrique/core-ui/releases), generated from the merged pull requests; there is no separate changelog.

## License

[Apache License 2.0](LICENSE) © 2026 La Fabrique
