---
name: uiuxicons-release
description: >-
  Releases UI/UX Icons, the uiuxicons repo: either a site-only push to
  uiuxicons.com or a full versioned npm release of the @uiuxicons packages. Use
  when the user wants to commit, push, deploy, version, release or publish
  uiuxicons, or to ship icons already exported into it. A plain "push" or
  "release" about UI/UX Engine, UI/UX Engine Pro or the UI/UX Icons Generator is
  not for this skill.
---

# Release UI/UX Icons

Two ways to ship changes in this repo, driven by two independent triggers:

- Push to `main` -> CI + site deploy (uiuxicons.com).
- Push a `vX.Y.Z` tag -> npm publish of `@uiuxicons/core`, `@uiuxicons/react`, `@uiuxicons/react-native`, and `@uiuxicons/vue` (OIDC, no tokens).

## Pick the path

```mermaid
flowchart TD
  start["Change is ready to ship"] --> q{"Do icons or the published package API change?"}
  q -->|"No - site/docs/styles/scripts only"| siteOnly["Site-only path"]
  q -->|"Yes - icons added/changed or API change"| release["Full release path"]
```

- Site/docs/styles/scripts only, no icon or package API change -> **Site-only path**.
- New or changed icons, or any change npm consumers should receive -> **Full release path**.

When unsure, prefer the full release path if `exports/` or `packages/*/src/` changed.

## Site-only path

For changes that only affect the site, docs, styles, or build scripts:

```bash
git add -A
git commit -m "..."
npm run build          # verify dist/ builds cleanly
git push origin main   # triggers CI + deploy.yml
```

## Full release path

Run these in this exact order (do not run `npm test` before `npm run build`):

```bash
npm run sync                  # update icons.meta.json from exports/ (auto-fills category + enriched tags)
npm run build                 # assigns codepoints + regenerates React/React Native/Vue package sources
npm test                      # typecheck + integrity (passes only after build)
npm run release -- patch      # see bump convention below; commits "Release vX.Y.Z" and tags
git push origin main vX.Y.Z   # pushes BOTH refs: main (CI + deploy) and tag (npm publish)
```

### Bump convention (pre-1.0)

While the library is 0.x, routine releases bump `patch` so versions grow slowly
during the icon build-out phase:

- New or changed icons, fixes, docs -> `patch` (default). Additive and safe;
  consumers on `^0.x.y` receive these automatically.
- Breaking changes (icon renames/removals, component API changes) -> `minor`.
  Caret ranges pin the minor at 0.x, so breaking releases are opt-in for consumers.
- `major` is reserved for the 1.0 release (after which: breaking -> major,
  new icons -> minor, fixes -> patch).

### What `npm run release` does

- Runs a full `npm run build` and aborts if the build changed tracked files (stale codegen guard), then runs `npm test`.
- Bumps the version in `package.json`, `packages/core/package.json`, `packages/react/package.json`, `packages/vue/package.json`, and `packages/react-native/package.json` in lockstep, then syncs `package-lock.json` (`npm install --package-lock-only`).
- Writes/appends a changelog entry to `changelog/<YYYY-MM-DD>.txt`, format: `Released vX.Y.Z: @uiuxicons/core, @uiuxicons/react, @uiuxicons/react-native, and @uiuxicons/vue at X.Y.Z, <N> icons.`
- Builds and tests again at the new version, so the local `dist/` carries it too. If this fails, nothing is committed or tagged, but the version files and changelog are changed: undo them before trying again.
- Commits `Release vX.Y.Z` and creates the `vX.Y.Z` tag.
- Does NOT push (pushing the tag is the deliberate publish trigger).

## Gotchas

- `npm run sync` auto-assigns each new icon a `category` (`inferCategory`) and enriched search `tags` (`enrichTags`, from the synonym dictionary in `scripts/categories.js`). Eyeball the new `icons.meta.json` entries; to fine-tune, edit `TOKEN_SYNONYMS`/`NAME_EXTRAS` in `scripts/categories.js` or override `category`/`tags` per-icon in `icons.meta.json` (custom values win and are never overwritten).
- Codepoints are assigned during the build (`buildCodepointMap` in `scripts/font.js`), not by sync. `npm test` only passes after `npm run build`, so never run test between sync and build.
- `npm run release` requires a clean working tree and verifies all five `package.json` versions match before bumping (`scripts/release.js`).
- `@uiuxicons/core` contents (`svg/`, `font/`, `uiuxicons.json`, `codepoints.json`) are generated from `dist/` by the build and gitignored. Never commit them; a build must run before publishing so they exist.
- Pushing `main` triggers CI (`.github/workflows/ci.yml`) and site deploy (`.github/workflows/deploy.yml`). Pushing the `vX.Y.Z` tag triggers npm publish via OIDC (`.github/workflows/publish.yml`). The tag is the only publish trigger.
- `dist/` is generated and gitignored. Never commit it.
- The site (including the per-icon pages under `/icons/` and the sitemap) regenerates on every build; deploying `main` ships them automatically - no separate step.
- The build also generates a per-icon Open Graph PNG for every icon page (`scripts/og-images.js`, rasterized with `@resvg/resvg-js` using the fonts committed in `assets/og/`). They land in `dist/og/` and deploy with the site - no separate step, but expect the build to take a bit longer.
- Ignore the `npm warn Unknown env config "devdir"` line in command output. It is sandbox env noise, not a repo issue.

## Verify a release

After the publish workflow finishes:

```bash
npm view @uiuxicons/core version
npm view @uiuxicons/react version
npm view @uiuxicons/react-native version
npm view @uiuxicons/vue version
```

All four should report the new version. npm can take up to six minutes to list it after the
workflow has finished.

## After a release

If icons were added or changed, remind the user that the UI/UX Icons Figma plugin carries one pinned
`@uiuxicons/core` version. It has to be updated to this release before the Figma library can get the
icons. A release can be skipped, since the plugin catches up in one run.
