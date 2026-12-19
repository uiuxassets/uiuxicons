---
title: Web Font
---

The ZIP includes `font/<variant>/` with `.woff2` and `.ttf` for each weight, plus `font/uiuxicons.css` (generated `@font-face` rules, the icon classes and attributes) and `font/codepoints.json`.

**Duotone in fonts:** single-color only (glyph outline). Use SVG or React for real duotone accents.

### Use uiuxicons.css (recommended)

Keep `uiuxicons.css` in the same folder as `line/`, `duotone/`, and `solid/` so the `url(...)` paths resolve. Link it from your HTML:

```html
<link rel="stylesheet" href="./font/uiuxicons.css" />
```

Classes say which icon an element is, and attributes say how it looks:

<table>
  <thead>
    <tr>
      <th scope="col">Class or attribute</th>
      <th scope="col">Description</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>uiux-icon</code></td>
      <td>Base class: sizing, smoothing, and the Line variant at regular weight</td>
    </tr>
    <tr>
      <td><code>uiux-icon-&lt;icon-id&gt;</code></td>
      <td>The glyph, by the kebab-case id matching the SVG file name (e.g. <code>uiux-icon-gear</code>, <code>uiux-icon-app-window</code>)</td>
    </tr>
    <tr>
      <td><code>data-uiux-variant="line"</code>, <code>"duotone"</code>, or <code>"solid"</code></td>
      <td>Icon variant</td>
    </tr>
    <tr>
      <td><code>data-uiux-weight="light"</code>, <code>"regular"</code>, or <code>"bold"</code></td>
      <td>Icon weight</td>
    </tr>
  </tbody>
</table>

The two classes are enough for the defaults:

```html
<span class="uiux-icon uiux-icon-gear" aria-hidden="true"></span>
<span class="uiux-icon uiux-icon-gear" data-uiux-variant="solid" data-uiux-weight="bold" aria-hidden="true"></span>
```

The stylesheet defines `::before { content: "\e…" }` per icon. The variant attribute (e.g. `data-uiux-variant="solid"`) sets `font-family: "UIUX Icons Solid"` and the weight attribute (e.g. `data-uiux-weight="bold"`) sets `font-weight: 700`. Both apply only together with the `uiux-icon` class on the same element.

### Codepoints

Glyphs use the private-use area starting at `U+E001`, with the same mapping in every font file. Codepoints are **stable across releases**: once an icon is assigned a codepoint it keeps it forever, and new icons are appended after the highest existing codepoint. `codepoints.json` maps each id to a decimal codepoint for scripts or custom CSS.

### Raw HTML without the bundle

HTML has no named entity for custom PUA glyphs, only numeric references work unless you use the generated CSS:

```html
<span class="uiux-icon" style="font-family: 'UIUX Icons Line', monospace; font-weight: 400" aria-hidden="true">&#xe001;</span>
```

Ligatures (typing the icon name) are not supported, fixed codepoints only.

Prefer **React**, **Vue**, or **inline SVG** when you need duotone, precise sizing, or tree-shaking.
