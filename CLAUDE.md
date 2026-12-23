# core-ui: framework library bundled at build time

`core-ui` holds everything shared between the web-apps: the theme, the components and common non-visual code (OpenID Connect sign-in…). It is framework code, generic and reusable: each web-app takes what it needs, and it must work in any React project, outside the platform. It has no Docker image: each web-app bundles it.

```
src/
├─ theme.css          Tailwind v4, shadcn/ui variables, colors and fonts
├─ primitives/        shadcn/ui components on Base UI (button, dialog…)
├─ <Component>.tsx    components shared by the interfaces (AppShell, Feedback, PageHeading…)
└─ <capability>/      common non-visual code, one folder per capability (auth/: OpenID Connect sign-in for a SPA, table/: sort, search, filter and pagination state, upload/: file validation and upload queue, highlight/: code highlighting, category/: categorical colors, theme-script/: theme applied before the first paint)
storybook/            component gallery: a separate project with its own package.json, not shipped
docs/                 usage guides for the non-visual capabilities, linked from the README
```

## Where code goes

| I want… | I write it in… |
|---|---|
| a color, a font, a global style | `src/theme.css` |
| a shadcn/ui component | `npx shadcn add <component>` at the repository root |
| a presentational component used by several web-apps | `src/<Component>.tsx` |
| a non-visual mechanism reused by several web-apps (sign-in, HTTP client…) | `src/<capability>/`, exported by `package.json` |
| a component or mechanism used by a single web-app | its own `src/shared/`, not here |

## Library rules

- Generic: no value specific to the platform or to a web-app (URL, OAuth client name, route, business label). Whatever varies is a parameter supplied by the web-app (`createOidcAuth({ authority, clientId, homePath })`).
- No call to a platform API, no imposed router: a mechanism returns functions, the web-app wires them.
- A web-app imports `core-ui/primitives/<component>`, `core-ui/<Component>` or `core-ui/<capability>`, and `core-ui/theme.css` in `main.tsx`.

## Dependencies

- Don't add libraries. The dependencies in `package.json` are enough: React, Base UI, `cn`, `class-variance-authority`, `lucide-react`, Tailwind, `oidc-client-ts`.
- Need a new component: copy it (`npx shadcn add <component>`, or copy-paste from the shadcn/ui docs), then adapt it. Copied code is ours.
- Need a utility (date, debounce, formatting): a few lines written here, or a browser API (`Intl`, `URL`, `AbortController`, `structuredClone`), rather than a package.
- `storybook/` is tooling, not the library: its own dependencies (Storybook, Vite) stay in `storybook/package.json`, exact versions. Stories use the CSF Next format (`preview.meta()`, `meta.story()`), with no default export; only the `.storybook/` config files need one.
- Every component has a story whose props are Storybook controls (`args` + `argTypes`), so each one can be tried without editing code: `text` for labels, `boolean` for flags, `select` for variants and sizes, and a `select` over a few sample nodes for a `ReactNode` prop such as an icon or an action (with a "none" option when it is optional). Type story-only args with `meta.type<{ args: … }>()`. Fixed stories stay for compositions that controls can't express.
- If a dependency is truly unavoidable: exact version (no `^`), actively maintained, no heavy transitive dependencies, justified in the commit.

## Components

- Named, exported functions (`export function StatTile(…)`), one responsibility each. No `React.FC`, no classes, no default exports.
- Props typed inline or with a local `type`; extend the native element with `ComponentProps<'div'>` and spread `...props` last so the caller keeps control.
- `ref` is a regular prop: never `forwardRef`.
- Always accept `className` and merge it last: `cn('base classes', condition && 'class', className)`.
- Visual variants with `cva` + `VariantProps`, not stacked ternaries in `className`.
- Polymorphism through Base UI's `render` prop (`useRender` + `mergeProps`), no `asChild` or `as` prop.
- `data-slot="<name>"` on the root and parts of a component, for CSS targeting (`in-data-[slot=…]`, `has-data-[…]`).
- Composition over configuration: subcomponents (`Card`, `CardHeader`, `CardContent`) and `children`/`ReactNode` props rather than a long list of boolean props.
- Displayed text comes from the caller (`ReactNode` props): no hard-coded business labels.
- One-line JSDoc on each exported component: what it is for, not how it works.

## Styling (Tailwind v4 + shadcn/ui)

- Theme tokens only: `bg-card`, `text-muted-foreground`, `ring-ring`, `border-border`… Never a hard-coded color (`#…`, `bg-blue-500`). A new color is declared in `theme.css`.
- No separate CSS and no `style={{}}` except for a truly dynamic value (computed CSS variable).
- States driven by attributes, not JS: `data-[open]:`, `aria-invalid:`, `disabled:`, `group-*`, `has-*`, `focus-visible:`.
- Mobile first, then `sm:` `md:` `lg:`. Both light and dark themes stay readable (`dark:` when a token isn't enough).
- Icons from `lucide-react`, sized by the parent (`[&_svg]:size-4`).

## State and data

- Minimal state: anything computable from props or other state is computed during render, not kept in a synced `useState`.
- State lives as close as possible to where it's used; lift it only when two components share it. Context is for cross-cutting data (theme, session, sidebar), not for avoiding three levels of props.
- `<Context value={…}>` directly (no more `.Provider`), read with `use(Context)`.
- To reset state, change the component's `key`, not an effect.
- Updates depending on previous state use the functional form: `setCount(c => c + 1)`.
- Immutability: never mutate a prop or state (`toSorted`, `with`, spread).

## Effects

- An effect synchronizes with an external system (DOM, subscription, timer, browser API). No effects to derive data, react to a user event or chain `setState` calls.
- User-action logic goes in the event handler, not in an effect watching state.
- Every effect cleans up what it opens (listener, timer, `AbortController` for a `fetch`).
- Subscribing to an external source: `useSyncExternalStore` rather than `useEffect` + `useState`.
- Complete, honest dependency arrays; if the list gets in the way, the effect is badly split (`useEffectEvent` to read a fresh value without re-triggering).

## React 19

- Forms: `<form action={fn}>`, `useActionState` for result and pending state, `useFormStatus` in buttons, `useOptimistic` for immediate feedback.
- Transitions: `useTransition` / `startTransition` for non-urgent updates, `useDeferredValue` for input filtering a long list.
- Async: `use(promise)` with `<Suspense fallback>` and an error boundary, rather than hand-rolled `isLoading` flags.
- Metadata (`<title>`, `<meta>`, `<link>`) rendered directly in the component.
- React Compiler–compatible code: pure components and hooks, no reading `ref.current` during render. Hence no `useMemo`/`useCallback`/`memo` by reflex; only for a measured expensive computation or a stable identity required by a dependency.

## Hooks

- A custom hook (`useXxx`) as soon as stateful logic repeats; it returns values and functions, not JSX.
- Rules of hooks: called at the top level, never inside a condition or loop.
- `useId` for identifiers (`htmlFor`, `aria-describedby`), never fixed or random ids.

## Lists and rendering

- Stable `key` from the data, never the index for a list that changes.
- Conditionals: `cond && <X />` only when `cond` is a boolean (not `0`); otherwise a ternary or `!!`.
- Fragments `<>…</>` rather than a needless `div`.

## Accessibility

- Semantic HTML first (`button`, `a`, `nav`, `main`, `table`, `label`); Base UI primitives handle keyboard, focus and ARIA for interactive components: rely on them rather than rewriting them.
- Every control has an accessible name (visible label, `aria-label` for an icon button, `sr-only`).
- Visible focus (`focus-visible:ring-*`), sufficient contrast, `role="alert"` reserved for errors.

## TypeScript

- `strict`, no `any` and no `as` to silence the compiler; `unknown` then narrow.
- `import type` for types (`verbatimModuleSyntax`).
- String literal unions (`'default' | 'success'`) rather than `enum`.
- Relative internal imports (`./primitives/alert.tsx`, `./button` within primitives), never the `@/` alias.
- `npm run typecheck` passes before every commit.

## Code

- No dead code, no `console.log`.
- Comments in English, only for the why (constraint, non-obvious choice, pitfall): never the what or the how, which the code already says. If the code is enough, no comment.
- Naming: components in `PascalCase`, shared component files `PascalCase.tsx`, primitives `kebab-case.tsx`, `onXxx` handler props and `handleXxx` internally.
- Repository style: 4-space indent, single quotes, semicolons.
