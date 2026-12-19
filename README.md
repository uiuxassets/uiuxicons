# UI/UX Icons

A clean, consistent icon library for modern interfaces.

**3 variants** × **3 weights** = 9 combinations per icon.

| Variant | Weights |
|-------|---------|
| Line | Light, Regular, Bold |
| Duotone | Light, Regular, Bold |
| Solid | Light, Regular, Bold |

Free and open source. MIT licensed.

## Quick Start

Clone the repo and build all assets (optimized SVGs, fonts, React and Vue packages, and the docs site):

```bash
npm install
npm run build
```

Then preview the built site locally with clean URLs (so `/docs`, `/examples`, etc. resolve just like production):

```bash
npm run preview
```

## Commands

| Command | Description |
|---------|-------------|
| `npm run sync` | Sync metadata with exports folder |
| `npm run build` | Full build (optimize + JSON + ZIPs + site) |
| `npm run preview` | Serve `dist/` locally with clean URLs (preview the built site) |
| `npm test` | Run test suite |
| `npm run test:watch` | Run tests in watch mode |

Site styles: [`styles/index.css`](styles/index.css) (Tailwind) compiles to a content-hashed `dist/styles.<hash>.css` for cache busting.

## Adding Icons

1. Export SVGs from Figma to `exports/{variant}/{weight}/`
2. Run `npm run sync` - generates metadata for new icons, including an inferred category and enriched search tags (synonyms) via `scripts/categories.js`
3. Review `icons.meta.json`; any `category`/`tags` you set there override the generated values and are never overwritten
4. Run `npm run build`

## Output

```
dist/
├── index.html
├── examples.html
├── styles.<hash>.css
├── icon.png             ← from assets/ (favicon, Apple touch, OG image)
├── uiuxicons.json
├── uiuxicons/
│   ├── line-light/
│   ├── line-regular/
│   ├── line-bold/
│   ├── duotone-light/
│   ├── duotone-regular/
│   ├── duotone-bold/
│   ├── solid-light/
│   ├── solid-regular/
│   └── solid-bold/
├── font/
│   ├── line/
│   ├── duotone/
│   ├── solid/
│   ├── uiuxicons.css
│   └── codepoints.json
└── downloads/
    └── uiuxicons.zip    ← svg/, font/ (+ uiuxicons.css, codepoints.json), LICENSE, README.md
```

## Using the Assets Directly (npm / CDN)

The raw assets (SVGs, web font, metadata) are published as [`@uiuxicons/core`](https://www.npmjs.com/package/@uiuxicons/core) - no code, no dependencies:

```bash
npm install @uiuxicons/core
```

```js
import gear from "@uiuxicons/core/svg/line-regular/gear.svg";
import meta from "@uiuxicons/core/uiuxicons.json";
```

Or straight from a CDN without any build tools:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@uiuxicons/core@0.9/font/uiuxicons.css" />
<span class="uiux-icon uiux-icon-gear" aria-hidden="true"></span>
```

See [packages/core/README.md](packages/core/README.md) for full documentation.

## Using with React

Install the React package (requires **React 19** or later):

```bash
npm install @uiuxicons/react
```

Import and use icons:

```tsx
import { IconGear, IconHouse, IconCalendar } from "@uiuxicons/react";

<IconGear />
<IconGear variant="duotone" weight="bold" />
<IconGear variant="solid" size={32} className="text-blue-500" />
```

### Props

| Prop | Type | Default |
|------|------|---------|
| `variant` | `"line"` \| `"duotone"` \| `"solid"` | `"line"` |
| `weight` | `"light"` \| `"regular"` \| `"bold"` | `"regular"` |
| `size` | `number` \| `string` | `24` |
| `color` | `string` | inherits from CSS |
| `className` | `string` | - |

All standard SVG attributes are also accepted.

### With shadcn/ui

```tsx
import { IconGear } from "@uiuxicons/react";
import { Button } from "@/components/ui/button";

<Button variant="outline" size="icon">
  <IconGear className="size-4" />
</Button>
```

### Duotone Accent

The accent layer is filled at 25% opacity with `--uiux-color-icon-accent`, or with the current color while that isn't set:

```tsx
<IconGear
  variant="duotone"
  className="text-foreground [--uiux-color-icon-accent:theme(colors.primary)]"
/>
```

### Accessibility

Icons are decorative by default (`aria-hidden="true"`). Add `aria-label` or `title` to make them accessible:

```tsx
<IconGear aria-label="Settings" />
```

## Using with React Native

Install the React Native package with `react-native-svg` (requires **React Native 0.79** or later; works with Expo):

```bash
npm install @uiuxicons/react-native react-native-svg
```

Import and use icons:

```tsx
import { IconGear } from "@uiuxicons/react-native/icons/gear";

<IconGear />
<IconGear variant="duotone" weight="bold" color="#0a0a0a" accentColor="#8A38F5" />
<IconGear variant="solid" size={32} accessibilityLabel="Settings" />
```

Same props as the React package, plus `accentColor` for the duotone layer (React Native has no CSS variables). Per-icon imports keep Metro bundles small. See [packages/react-native/README.md](packages/react-native/README.md) for full documentation.

## Using with Vue

Install the Vue package (requires **Vue 3.5** or later):

```bash
npm install @uiuxicons/vue
```

Import and use icons:

```vue
<script setup>
import { IconGear, IconHouse, IconCalendar } from "@uiuxicons/vue";
</script>

<template>
  <IconGear />
  <IconGear variant="duotone" weight="bold" />
  <IconGear variant="solid" :size="32" class="text-blue-500" />
</template>
```

Same props as the React package (`variant`, `weight`, `size`, `color`), plus `title` for accessible labels. See [packages/vue/README.md](packages/vue/README.md) for full documentation.

## Using the SVGs Directly

Icons use `currentColor` - set color via CSS:

```html
<div style="color: #8A38F5;">
  <svg>...</svg>
</div>
```

### Duotone Accent (CSS)

```css
:root {
  --uiux-color-icon-accent: #8a38f5;
}
```

## Specs

- 24×24 viewBox
- `currentColor` fill/stroke
- Line weights: 1px (light), 1.5px (regular), 2px (bold)

## Project Structure

```
exports/          ← source SVGs from Figma (line/duotone/solid × light/regular/bold)
scripts/          ← build pipeline (optimize, fonts, metadata, React/React Native/Vue codegen, site)
packages/core/    ← @uiuxicons/core npm package (SVGs, web font, metadata; populated by the build)
packages/react/   ← @uiuxicons/react npm package (TypeScript, dual ESM/CJS)
packages/react-native/ ← @uiuxicons/react-native npm package (react-native-svg, dual ESM/CJS)
packages/vue/     ← @uiuxicons/vue npm package (TypeScript, dual ESM/CJS)
docs/             ← markdown content for the docs site
styles/           ← Tailwind CSS source for the docs site
tests/            ← Vitest test suite
dist/             ← build output (gitignored)
```

## Contributing

Every icon is drawn in-house to keep all 9 variants consistent, so icon pull requests are not accepted. Instead, [request an icon](https://github.com/uiuxassets/uiuxicons/issues/new?template=icon-request.yml) - concrete use cases help us prioritize.

Bug fixes for the packages, build scripts, site, and docs are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT - free for personal and commercial use.

The MIT License asks that the copyright and license notice stay with copies of the icons. The `LICENSE` file shipped with the npm packages and the ZIP covers this, and the React, React Native, Vue, and font CSS files carry an `@license` header that bundlers preserve automatically.

### Credit

Visible credit is appreciated, not required. If UI/UX Icons helped your project, a link back helps others find it:

```html
Icons by <a href="https://uiuxicons.com">UI/UX Icons</a>
```

### Trademarks

The MIT License covers the icons and code, not the UI/UX Icons or UI/UX Assets names and logos. Forks must use their own name and branding. See [TRADEMARKS.md](TRADEMARKS.md).

---

**[uiuxicons.com](https://uiuxicons.com)** · [GitHub](https://github.com/uiuxassets/uiuxicons) · Made by [UI/UX Icons](https://uiuxicons.com)
