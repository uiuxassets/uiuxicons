---
name: uiuxicons-new-icons
description: >-
  Validates names, categorizes, and tags icons newly exported into UI/UX Icons, the
  uiuxicons repo, and verifies the build locally without publishing. Use when the
  user runs /uiuxicons-new-icons or asks to check icon names, categorize, tag, or
  prepare new icons there (but not release/publish).
disable-model-invocation: true
---

# New Icons

Prepares newly added icons for review: checks names, assigns categories and search
tags, then verifies the build locally.

**This skill stops before publishing.** It never commits, tags, releases, or pushes.
When the user is ready to ship, hand off to the `uiuxicons-release` skill.

## Workflow

Copy this checklist and track progress:

```
- [ ] 1. Identify new icons
- [ ] 2. Check names against conventions (before sync)
- [ ] 3. npm run sync (assign category + tags)
- [ ] 4. Review and fine-tune categories + tags
- [ ] 5. Propose a new category only if none fit
- [ ] 6. npm run build
- [ ] 7. npm test
- [ ] 8. Stop and report
```

### 1. Identify new icons

```bash
git status --short exports/
```

New icons appear as untracked `.svg` files. The canonical source is
`exports/line/regular/` - `npm run sync` reads names from there.

New icons normally come from the UI/UX Icons Generator
(`../uiuxicons-generator`, `npm run export` there), which writes all 9 variant files at
once. Each exported icon has `../uiuxicons-generator/icons/<name>/icon.json` with its
intended `category` and a one-line `concept`; use them in steps 4 and 8.

### 2. Check names against conventions (before sync)

This is a **check only** — never rename files in the repo. The generator
(`../uiuxicons-generator`) is the source of truth: icon filenames come from its
export into `exports/` (older icons came from Figma). The generator already lints
names with these same rules, so a divergence here is rare. If a name diverges,
report the proposed correct name and **stop**; the user renames the icon in the
generator (`icons/<name>/`) and re-exports, then the workflow resumes from step 1.
Never `git mv` / `mv` icon files under `exports/` — that drifts from the generator
and must be done across all 9 variant folders anyway.

- **Hard rule:** the name must match `ICON_NAME_RE` `/^[a-z0-9-]+$/` (lowercase
  letters, digits, hyphens only), enforced by `assertSafeIconName` in
  [scripts/icon-names.js](scripts/icon-names.js). `npm run sync` throws otherwise.
- **Conventions** (inferred from existing names in
  [icons.meta.json](icons.meta.json), not enforced by a script - compare each
  new name against existing families):
  - `base-modifier` order: `grid-plus`, not `plus-grid` or `gridplus`.
  - Shared modifier vocabulary: prefer `plus` / `minus` / `x` / `check` over
    `add` / `remove` / `close` / `done`.
  - Shape qualifiers come right after the glyph: `{glyph}-{shape}` when there is
    no direction (`plus-circle`, `x-square`), `{glyph}-{shape}-{direction}` when
    there is one (`arrow-circle-down`, `chevron-circle-up`). Never
    `arrow-left-square` or `circle-plus`.
  - Directional suffixes: `-up` / `-down` / `-left` / `-right`, always the final
    segment, with vertical before horizontal (`arrow-down-left`, not
    `arrow-left-down`).
  - Match singular/plural to siblings (`rows`, `columns`).

The public naming convention is documented in
[docs/01-introduction.md](docs/01-introduction.md) — keep the two in sync if
conventions evolve.

### 3. npm run sync

```bash
npm run sync
```

Auto-fills each new icon's `category` (`inferCategory`) and enriched search `tags`
(`enrichTags`) into [icons.meta.json](icons.meta.json). Note the
`+ <name> -> <category>` lines it prints.

### 4. Review and fine-tune categories + tags

Confirm each new icon's `category` is correct and `tags` are not sparse. An icon
that silently lands in `general` usually means no pattern in
[scripts/categories.js](scripts/categories.js) matched its name.

Fine-tune, preferring the source of truth so future icons benefit:

- **Wrong/missing category for a naming family** -> add a pattern to
  `CATEGORY_PATTERNS` in [scripts/categories.js](scripts/categories.js).
- **Sparse tags for a new token** -> add to `TOKEN_SYNONYMS` (keyed by a name token)
  or `NAME_EXTRAS` (keyed by the full icon name) in
  [scripts/categories.js](scripts/categories.js), then re-run `npm run sync`.
- **One-off override** -> edit `category` / `tags` directly in
  [icons.meta.json](icons.meta.json). Custom values win and are never
  overwritten by sync.

### 5. Propose a new category (only when none of the existing fit)

First genuinely try to place the icon in an existing category (see the enum in
[scripts/categories.js](scripts/categories.js)). Landing in `general` is a
smell to investigate, not an automatic signal to invent a category.

If a new category is truly warranted, STOP and ask the user for approval, presenting:

- the proposed lowercase category name,
- why no existing category fits,
- the exact edits required to keep the taxonomy consistent:
  1. Add the string to `category.enum` in
     [icons.meta.schema.json](icons.meta.schema.json).
  2. Add the same string to `META_CATEGORIES` in
     [scripts/categories.js](scripts/categories.js). The two lists MUST stay
     identical: `isValidMetaCategory` rejects a category missing from `META_CATEGORIES`,
     and `inferCategory` would fall back to `general`.
  3. Optionally add a `CATEGORY_PATTERNS` entry so future icons auto-infer it.

After approval and edits, re-run `npm run sync` (or set the icon's `category`
directly in `icons.meta.json`).

### 6. npm run build

```bash
npm run build
```

Assigns codepoints and regenerates `dist/`, the React/Vue package sources, and
the `@uiuxicons/core` assets (`packages/core/svg`, `font`, metadata - gitignored).
Required before tests.

The build also generates a detail page per icon (`dist/icons/<name>.html`) and
adds it to `sitemap.xml` - fully automatic, no per-icon work. Optional
spot-check: `npm run preview`, then open `/icons/<new-name>`.

### 7. npm test

```bash
npm test
```

Typecheck plus integrity checks. Passes only after the build.

### 8. Stop and report

List the new icons with their final name, category, and tags; note any naming
issues flagged (awaiting a rename + re-export from the generator) or new category applied;
and confirm the build and tests passed. Hand off to `uiuxicons-release` only
when the user is ready.

## Gotchas

- Run strictly `sync` -> `build` -> `test`. Never run `npm test` between sync and
  build - codepoints are assigned during build (`scripts/font.js`), so the integrity
  test fails otherwise.
- A category lives in TWO places that must stay identical: `category.enum` in
  `icons.meta.schema.json` and `META_CATEGORIES` in `scripts/categories.js`.
- Custom `category` / `tags` in `icons.meta.json` are never overwritten by sync.
- Never rename icons in `exports/` yourself. Propose the corrected name, wait for
  the user to rename in the generator and re-export, then resume. A partial rename across
  the 9 variant folders fails the integrity test.
- Never hand-edit exported SVGs here. Fixes happen in the generator's `source.svg`
  and are re-exported, so all 9 variants stay consistent.
- `dist/` is generated and gitignored - never stage or commit it.
- Do NOT run `npm run release`, create tags, commit, or push. The tag is the
  deliberate publish trigger, handled by `uiuxicons-release`.
- Ignore the `npm warn Unknown env config "devdir"` line in command output; it is
  sandbox env noise, not a repo issue.
