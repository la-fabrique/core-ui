---
name: fix-issue
description: Resolve a GitHub issue of core-ui end to end — branch from an up-to-date main, check the issue still applies, implement it, then commit, push and open a pull request that closes it. Use when the user asks to fix, resolve, handle or work on an issue (by number or link).
---

# Fix an issue

`main` only changes through a pull request. One issue, one branch, one PR. Never merge the PR: that stays the user's call.

## 1. Start from an up-to-date main

```bash
git status --porcelain                          # must be empty
git switch main && git pull --ff-only
```

Uncommitted changes: stop and ask what to do with them (never stash or discard on your own).

## 2. Read the issue

```bash
gh issue view <n> --comments
```

No number given: list `gh issue list` and ask which one. Issue closed: stop and say so.

## 3. Check it still applies

Before writing code, look for what the issue asks in the current `main`:

```bash
git log --oneline --grep "#<n>" origin/main     # already referenced by a commit
gh pr list --state all --search "<n> in:body"   # PR already open or merged
```

Then read the code the issue is about (`src/`, `storybook/`, `test/`) and check whether the bug still reproduces or the feature is still missing.

- Already done: stop, show the evidence (commit, file, line) and offer to close the issue with a comment. Don't close it without asking.
- Partly done or the need has changed: say what is left and confirm the scope with the user before going on.
- Ambiguous or a design choice belongs to the user (API shape, naming visible to apps): ask before coding.

## 4. Branch

```bash
git switch -c <type>/<short-slug>
```

`<type>` follows Conventional Commits: `feat` for a new component or capability, `fix` for a bug, `docs`, `refactor`, `chore`… Slug in kebab-case from the issue title (`feat/meter`, `fix/file-size-label`).

## 5. Implement

Follow `CLAUDE.md` (library rules, components, styling, React 19, TypeScript). For this repository that usually means:

- a component: `src/<Component>.tsx` (or `src/primitives/<name>.tsx` through `npx shadcn add`), plus a story in `storybook/` (CSF Next) covering its states, with a control for each prop (see `CLAUDE.md`)
- a non-visual capability: `src/<capability>/`, exported in `package.json`, with unit tests in `test/*.test.ts`
- a bug: a test that fails before the fix when the code is testable
- `README.md` updated if it lists components or capabilities

Do everything the issue asks; anything out of scope noticed along the way goes in the PR body, not in the diff.

## 6. Verify

The same checks as CI:

```bash
npm run typecheck
npm test
(cd storybook && npm run typecheck && npm run build)
```

All must pass. For a visual change, look at the story running (`cd storybook && npm run storybook`) in light and dark themes when a browser is available.

## 7. Commit, push, open the PR

Conventional Commits, message in English: a subject `<type>(<scope>): <what>` and a body explaining the why, the same style as `git log`.

```bash
git add <files>
git commit                                      # subject + body
git push -u origin <branch>
gh pr create --title "<commit subject>" --body "<what and why, how it was checked>

Closes #<n>"
```

Then check the CI:

```bash
gh pr checks --watch --fail-fast
```

A failing check: fix it, commit, push again. Report the PR link to the user.
