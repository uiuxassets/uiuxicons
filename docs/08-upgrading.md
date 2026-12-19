---
title: Upgrading to 0.9
---

UI/UX Icons 0.9 gives every name it puts on a page the `uiux` prefix that UI/UX Engine uses, so icons and Engine components share one vocabulary and never collide. The component APIs don't change: `variant`, `weight`, `size` and the per-icon imports work as before.

### Web font classes

| 0.8 | 0.9 |
|---|---|
| `class="uiuxicon"` | `class="uiux-icon"` |
| `class="uiux-gear"` | `class="uiux-icon-gear"` |
| `class="uiux-line"`, `uiux-duotone`, `uiux-solid` | `data-uiux-variant="line"`, `"duotone"`, `"solid"` |
| `class="uiux-light"`, `uiux-regular`, `uiux-bold` | `data-uiux-weight="light"`, `"regular"`, `"bold"` |

The bare `uiux-icon` class is the Line variant at regular weight, so most icons need only the two classes:

```html
<!-- 0.8 -->
<span class="uiuxicon uiux-duotone uiux-bold uiux-gear" aria-hidden="true"></span>

<!-- 0.9 -->
<span class="uiux-icon uiux-icon-gear" data-uiux-variant="duotone" data-uiux-weight="bold" aria-hidden="true"></span>
```

The 0.8 glyph classes `uiux-menu` and `uiux-link` are also UI/UX Engine component classes, so a page that loads Engine CSS needs the 0.9 font stylesheet.

### Duotone accent

The accent variable is `--uiux-color-icon-accent`, which UI/UX Engine sets from its theme. When it isn't set, the accent is the current color, as before.

```css
/* 0.8 */
.icon { --uiux-accent: #8a38f5; }

/* 0.9 */
:root { --uiux-color-icon-accent: #8a38f5; }
```

React Native components keep their `accentColor` prop.

### Metadata

`uiuxicons.json` lists the variants at the top level as `variants` (it was `styles`). Every icon comes in every variant and weight, so icons no longer carry their own `variants` list.

### CDN URLs

A CDN URL pinned to `@0` picks up 0.9 as soon as it's released. Pin the minor (`@0.8` or `@0.9`) or an exact version to choose when to upgrade.
