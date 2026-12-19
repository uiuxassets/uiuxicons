# @uiuxicons/core

The core assets of [UI/UX Icons](https://uiuxicons.com): optimized SVGs, the
icon web font, and metadata JSON. No code, no dependencies — use it with any
framework, build tool, or none at all.

**3 variants** (line, duotone, solid) × **3 weights** (light, regular, bold).

Looking for components? Use [`@uiuxicons/react`](https://www.npmjs.com/package/@uiuxicons/react),
[`@uiuxicons/react-native`](https://www.npmjs.com/package/@uiuxicons/react-native), or
[`@uiuxicons/vue`](https://www.npmjs.com/package/@uiuxicons/vue).

## Install

```bash
npm install @uiuxicons/core
```

## Contents

| Path | Description |
|------|-------------|
| `svg/{variant}-{weight}/{name}.svg` | Optimized SVGs, e.g. `svg/line-regular/gear.svg` |
| `font/{variant}/{weight}.woff2` (+ `.ttf`) | Web font per variant and weight |
| `font/uiuxicons.css` | `@font-face` rules, the icon classes and the variant and weight attributes |
| `font/codepoints.json` | Icon id → decimal codepoint |
| `uiuxicons.json` | Full metadata: names, categories, tags, and the variants and weights every icon has |
| `codepoints.json` | Copy of the codepoint map at the package root |

All SVGs are 24×24, use `currentColor`, and duotone accents read the
`--uiux-color-icon-accent` CSS variable.

## Use from a CDN

No build tools required. Web font via [jsDelivr](https://www.jsdelivr.com):

```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/@uiuxicons/core@0.8/font/uiuxicons.css"
/>

<span class="uiux-icon uiux-icon-gear" aria-hidden="true"></span>
```

Or reference a raw SVG directly:

```html
<img
  src="https://cdn.jsdelivr.net/npm/@uiuxicons/core@0.8/svg/line-regular/gear.svg"
  width="24"
  height="24"
  alt=""
/>
```

The same paths work on [unpkg](https://unpkg.com):
`https://unpkg.com/@uiuxicons/core@0.8/svg/line-regular/gear.svg`.

The range in these URLs is the current minor, which takes fixes but no breaking
release. Pin an exact version (e.g. `@0.4.0`) in production for full
reproducibility.

## Import in a bundler

Most bundlers import SVG and JSON files out of the box:

```js
import gear from "@uiuxicons/core/svg/line-regular/gear.svg";
import meta from "@uiuxicons/core/uiuxicons.json";
import codepoints from "@uiuxicons/core/codepoints.json";
```

## Web font classes

The base class `uiux-icon` and the glyph class `uiux-icon-{id}` say which icon
an element is. The bare base class is the Line variant at regular weight;
`data-uiux-variant` and `data-uiux-weight` on the same element change them.

```html
<span class="uiux-icon uiux-icon-gear" aria-hidden="true"></span>
<span class="uiux-icon uiux-icon-gear" data-uiux-variant="duotone" data-uiux-weight="bold" aria-hidden="true"></span>
```

Codepoints are stable across releases: once an icon is assigned a codepoint
it keeps it forever. Note the font renders duotone as a single color; use the
SVGs or component packages for real duotone accents.

## Building on top

This package is the canonical, versioned source of the icon assets. If you
want to build a port for another framework, generate from `svg/` and
`uiuxicons.json` here rather than scraping the repository or the site.

## License

MIT — see [LICENSE](./LICENSE). Keep the `LICENSE` file (or the `@license` header in `uiuxicons.css`) with copies of the assets. Visible credit is appreciated, not required: `Icons by <a href="https://uiuxicons.com">UI/UX Icons</a>`.

The UI/UX Icons name and logo are not covered by the MIT License — see [TRADEMARKS.md](https://github.com/uiuxassets/uiuxicons/blob/main/TRADEMARKS.md).

---

**[uiuxicons.com](https://uiuxicons.com)** · [GitHub](https://github.com/uiuxassets/uiuxicons)
