---
name: release
description: Cut a core-ui release — bump the version through a pull request, then push the vX.Y.Z tag that triggers the release workflow. Use when the user asks to create, cut or publish a release, or to tag a new version.
---

# Release core-ui

`main` only changes through a pull request, and the `release` workflow (`.github/workflows/release.yml`) fails if the tag doesn't match `package.json`. So the version bump goes through a PR first, the tag comes after the merge.

## 1. Pick the version

```bash
git fetch -q origin --tags
git describe --tags --abbrev=0 origin/main      # last tag
git log --oneline <last-tag>..origin/main       # what will ship
```

Semver from the Conventional Commits since the last tag, while in `0.x`:
- `feat` or a breaking change → minor (`0.2.0` → `0.3.0`)
- only `fix`, `chore`, `docs`, `ci`… → patch (`0.3.0` → `0.3.1`)

Nothing since the last tag: stop, there is nothing to release. Work not yet merged into `main` is not part of the release.

## 2. Bump through a pull request

```bash
git switch -c chore/release-X.Y.Z origin/main
npm version X.Y.Z --no-git-tag-version          # package.json + package-lock.json
```

Update the version in `README.md` (install line `github:la-fabrique/core-ui#vX.Y.Z` and the tag example in the Release section), then:

```bash
npm run typecheck
git commit -am "chore(release): X.Y.Z"
git push -u origin chore/release-X.Y.Z
gh pr create --title "chore(release): X.Y.Z" --body "<changes since the last tag, one line per commit>"
```

## 3. Merge, then tag

Only when the user asked for the merge:

```bash
gh pr checks <pr> --watch --fail-fast
gh pr merge <pr> --merge --delete-branch
git switch main && git pull
test "$(node -p 'require("./package.json").version')" = "X.Y.Z"
git tag vX.Y.Z && git push origin vX.Y.Z
```

## 4. Check the release

```bash
gh run watch "$(gh run list --workflow release --limit 1 --json databaseId -q '.[0].databaseId')" --exit-status
gh release view vX.Y.Z
```

The release must carry the `core-ui-X.Y.Z.tgz` archive. If the workflow fails, report the failing step; never move or delete a pushed tag without asking.
