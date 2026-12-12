<div align="center">

# core-ui

**The shared React foundation for La Fabrique web apps.**
Theme, components and OpenID Connect sign-in — shipped as source, compiled by your app.

[![CI](https://github.com/la-fabrique/core-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/la-fabrique/core-ui/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/la-fabrique/core-ui)](https://github.com/la-fabrique/core-ui/releases)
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
- [Release](#release)
- [License](#license)

## Why core-ui

- 🎨 **One look everywhere** — a single Tailwind CSS 4 theme with shadcn/ui variables, bundled fonts and automatic dark mode.
- 🧱 **Ready-made building blocks** — an app shell with a collapsible sidebar, breadcrumbs and user menu, plus 20 primitives built on Base UI.
- 🌍 **Any language** — the library ships no UI text: every label is a prop your app supplies in its own language (`texts` on `AppShell`, `closeLabel` on `dialog` and `sheet`, `sheetTitle`/`sheetDescription` on `sidebar`).
- 🔐 **Sign-in in three lines** — OpenID Connect with authorization code + PKCE, silent token renewal, step-up (`acr_values`, `max_age`).
- ⚡ **Zero build step** — exports point to TypeScript sources: your bundler compiles and tree-shakes only what you import.
- 📦 **No registry** — install straight from a GitHub tag.

## Installation

```bash
npm install github:la-fabrique/core-ui#v0.3.0
```

Peer dependencies: `react` and `react-dom` 19.

## Quick start

Import the theme once, at the root of your app:

```ts
import 'core-ui/theme.css';
```

Wrap your screens in the shell:

```tsx
import { AppShell } from 'core-ui/AppShell';
import { Button } from 'core-ui/primitives/button';

export function Layout({ children }: { children: React.ReactNode }) {
    return (
        <AppShell
            title="My app"
            logo={<img src="/logo.svg" alt="" />}
            home={<a href="/" />}
            nav={[{ label: 'Home', icon: <HomeIcon />, link: <a href="/" />, active: true }]}
            crumbs={[{ label: 'Home' }]}
            headerEnd={<Button>New</Button>}
            user={{ name: 'Ada Lovelace' }}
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
            }}
        >
            {children}
        </AppShell>
    );
}
```

Sign users in with any OpenID Connect provider:

```ts
import { createOidcAuth } from 'core-ui/auth';

export const auth = createOidcAuth({
    authority: 'https://sso.example.com/realms/acme',
    clientId: 'my-app',
    homePath: '/',
});

// Completes the callback, resumes the session, or redirects to sign-in.
const user = await auth.start();
```

## What's inside

| Import | Contents |
| --- | --- |
| `core-ui/theme.css` | Tailwind CSS 4 theme, shadcn/ui variables, Inter / Rajdhani / IBM Plex Mono fonts, dark mode, `shimmer` utility for pending text |
| `core-ui/auth` | `createOidcAuth` (`start`, `signIn`, `currentUser`, `signOut`, `onUserLoaded`), `accessTokenClaims` |
| `core-ui/table` | `useTableState` (sort, search, filters, page, page size; controlled or not), `viewRows` to filter, sort and paginate in the browser, `includesChoice`, `matchesText`, `activeFilterCount`, `pageCountOf` |
| `core-ui/upload` | `useFileUploads` (upload queue: concurrency, progress, cancel, retry, remove; you supply the `upload` function), `sendFile` (`fetch`-like, with upload progress; rejects with `SendFileError` on an HTTP error), `validateFiles` (`accept`, `maxSize`, `maxFiles`), `matchesAccept`, `formatFileSize` |
| `core-ui/AppShell` | App shell: sidebar, breadcrumbs, header actions, user menu; its own texts through `texts` |
| `core-ui/PageHeading` | Page title with lead text and actions |
| `core-ui/Surface` | Content panel, with an optional accent |
| `core-ui/Feedback` | `ErrorAlert`, `Notice`, `Loading` |
| `core-ui/ToneBadge` | Status badge: `ok`, `warn`, `neutral`, `danger` |
| `core-ui/DataTable` | Table toolbar and header: `SortableTableHead`, `TableToolbar`, `TableToolbarActions`, `TableSearch` (clear button, optional typing delay), `TableFilter` (multiple choice), `TablePagination`; for rows sorted and filtered in the browser or by the API |
| `core-ui/FileUpload` | `FileDropzone` (click, tap, keyboard or drag and drop; rejected files and folders reported with their reason; `stacked` or `inline`), `FileDropzoneIcon`, `FileDropzoneTitle`, `FileDropzoneDescription`, `FileUploadList`, `FileUploadItem` (preview, size, progress, message, actions), `FileChip` (compact tile from a name, type and size alone, for attachments: progress, actions, `render`), `FilePreview`, `FileProgress` |
| `core-ui/StatTile` | Dashboard indicator: label, value, optional detail and icon; becomes a link with `render` |
| `core-ui/primitives/*` | `alert`, `avatar`, `badge`, `breadcrumb`, `button`, `card`, `collapsible`, `dialog`, `dropdown-menu`, `input`, `label`, `native-select`, `separator`, `sheet`, `sidebar`, `skeleton`, `table`, `tabs`, `textarea`, `tooltip` |

## Vite setup

core-ui ships TypeScript sources, so your app needs a bundler that compiles `.tsx` — Vite works out of the box. Keep a single copy of React:

```ts
// vite.config.ts
export default defineConfig({
    resolve: { dedupe: ['react', 'react-dom'] },
});
```

## Local development

Work on core-ui and see your changes live in an app:

```bash
git clone https://github.com/la-fabrique/core-ui.git
cd my-app && npm link ../core-ui
```

When linked, let Vite serve the fonts from outside your project: `server: { fs: { allow: ['.', '../core-ui'] } }`.

Browse the components in Storybook (`storybook/`, a separate project that uses core-ui like an app does):

```bash
npm install                   # core-ui's own dependencies, used by the linked package
cd storybook && npm install
npm run storybook             # http://localhost:6006
```

The theme follows the system setting: switch to dark mode in the browser (DevTools → Rendering → `prefers-color-scheme`).

Check the types before pushing:

```bash
npm run typecheck
```

`main` only changes through a pull request, which needs the CI typecheck to pass.

## Release

1. Bump `version` in `package.json`.
2. Push a matching tag:

   ```bash
   git tag v0.3.0 && git push origin v0.3.0
   ```

The `release` workflow checks the types, makes sure the tag matches the version, and publishes a GitHub release with the package archive.

## License

[Apache License 2.0](LICENSE) © 2026 La Fabrique
