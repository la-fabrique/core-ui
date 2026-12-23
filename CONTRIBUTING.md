# Contributing to core-ui

## Rules

The conventions live in [CLAUDE.md](CLAUDE.md). The file is named after the coding agent that reads it, but its rules apply to every contributor:

- [where code goes](CLAUDE.md#where-code-goes) and [what makes the library generic](CLAUDE.md#library-rules);
- [adding a dependency](CLAUDE.md#dependencies): avoided, and justified in the commit when unavoidable;
- [components](CLAUDE.md#components), [styling](CLAUDE.md#styling-tailwind-v4--shadcnui) and [accessibility](CLAUDE.md#accessibility);
- [state](CLAUDE.md#state-and-data), [effects](CLAUDE.md#effects) and [React 19](CLAUDE.md#react-19);
- [TypeScript](CLAUDE.md#typescript) and [code style](CLAUDE.md#code).

Every component has a story in `storybook/stories/` whose props are Storybook controls. Every non-visual capability has tests in `test/` and its usage documented, in `docs/` or in the README.

## Propose a change

1. Set up the repository: see [Local development](README.md#local-development).
2. Create a branch from `main`, named `<type>/<short-slug>` (`feat/meter`, `fix/file-size-label`).
3. Commit in English with [Conventional Commits](https://www.conventionalcommits.org/): `<type>(<scope>): <what>`, and a body explaining why.
4. Run the checks below, then open a pull request that references its issue (`Closes #<n>`).

## Checks

The `ci` workflow runs on pull requests only: pushing a branch without one checks nothing. `main` requires its three jobs. To run the same checks locally, from the repository root:

| CI job | Local command |
| --- | --- |
| `typecheck` | `npm run typecheck` |
| `test` | `npm test` |
| `storybook` | `(cd storybook && npm run typecheck && npm run build)` |

CI uses Node.js 24 and installs with `npm ci`, here and in `storybook/`.

## The `.claude/` folder

Shared configuration for [Claude Code](https://code.claude.com/docs), optional for contributors:

- `settings.json`: makes background sessions work directly in the repository folder rather than in a separate git worktree.
- `skills/fix-issue`: takes an issue from branch to pull request.
- `skills/release`: prepares a release, from the version bump to the tag.

Both skills are plain Markdown and also read as step-by-step procedures.
