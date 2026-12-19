import { describe, it, expect } from 'vitest';
import { existsSync } from 'fs';
import { readFile } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { gzipSync } from 'zlib';

// Post-build checks for the generated website (runs after `npm run build`,
// skipped when dist/ is absent - CI always builds first).

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DIST = join(ROOT, 'dist');

const hasDist = existsSync(DIST);

const PAGES = ['index.html', 'docs.html', 'examples.html', 'changelog.html'];
const DOC_SECTIONS = ['introduction', 'download', 'react', 'react-native', 'vue', 'font', 'accessibility'];

describe.skipIf(!hasDist)('site output', () => {
  it.each(PAGES)('%s has full SEO head', async (page) => {
    const html = await readFile(join(DIST, page), 'utf8');
    expect(html).toMatch(/<title>[^<]+<\/title>/);
    expect(html).toContain('<meta name="description"');
    expect(html).toContain('<link rel="canonical"');
    expect(html).toContain('property="og:title"');
    expect(html).toContain('property="og:image"');
    expect(html).toContain('name="twitter:card"');
    expect(html).toContain('rel="icon"');
  });

  it.each([...PAGES, '404.html'])(
    '%s links a root-absolute fingerprinted stylesheet that exists',
    async (page) => {
      const html = await readFile(join(DIST, page), 'utf8');
      const match = html.match(/<link rel="stylesheet" href="\/(styles\.[a-f0-9]{10}\.css)">/);
      expect(match, `${page} should link /styles.<hash>.css`).not.toBeNull();
      expect(existsSync(join(DIST, match[1]))).toBe(true);
    }
  );

  it('404 page exists and is noindex', async () => {
    const html = await readFile(join(DIST, '404.html'), 'utf8');
    expect(html).toContain('<meta name="robots" content="noindex">');
  });

  it.each(DOC_SECTIONS)('docs.html contains the %s section', async (section) => {
    const html = await readFile(join(DIST, 'docs.html'), 'utf8');
    expect(html).toContain(`id="${section}"`);
  });

  it('docs.html ships the code copy button runtime and toast', async () => {
    const html = await readFile(join(DIST, 'docs.html'), 'utf8');
    expect(html).toContain('snippet-copy-btn');
    expect(html).toContain('function copyText');
    expect(html).toContain('id="toast"');
  });

  it('docs.html ships both syntax highlight palettes', async () => {
    const html = await readFile(join(DIST, 'docs.html'), 'utf8');
    // Dark palette (default) and light palette scoped under html.light
    expect(html).toContain('.hljs-keyword');
    expect(html).toContain('.light .hljs-keyword');
    expect(html).toContain('.light .hljs{color:');
    // Scoped light theme must not carry backgrounds; --code owns the block bg
    expect(html).not.toMatch(/\.light [^{}]*\{[^}]*background/);
  });

  it('sitemap.xml lists every page with absolute URLs', async () => {
    const xml = await readFile(join(DIST, 'sitemap.xml'), 'utf8');
    for (const page of PAGES) {
      const path = page === 'index.html' ? '' : page.replace(/\.html$/, '');
      expect(xml).toContain(`<loc>https://uiuxicons.com/${path}</loc>`);
    }
    expect(xml).not.toContain('localhost');
  });

  it('robots.txt allows crawling and points to the sitemap', async () => {
    const robots = await readFile(join(DIST, 'robots.txt'), 'utf8');
    expect(robots).toContain('Sitemap: https://uiuxicons.com/sitemap.xml');
    expect(robots).not.toMatch(/Disallow: \/\s*$/m);
  });

  it('font CSS uses font-display: swap', async () => {
    const css = await readFile(join(DIST, 'font', 'uiuxicons.css'), 'utf8');
    expect(css).toContain('font-display: swap');
    expect(css).not.toContain('font-display: block');
  });

  // Budgeted on gzipped bytes (what visitors download) and scaled by icon
  // count, so adding icons never fails it; only a costlier tile or page
  // chrome does. Measured at 417 icons: ~11.6 KB fixed + ~150 B per icon.
  it('index.html stays under the gzipped size budget', async () => {
    const FIXED = 16 * 1024;
    const PER_ICON = 190;
    const html = await readFile(join(DIST, 'index.html'));
    const meta = JSON.parse(await readFile(join(DIST, 'uiuxicons.json'), 'utf8'));
    const budget = FIXED + PER_ICON * meta.icons.length;
    expect(gzipSync(html).length).toBeLessThan(budget);
  });

  it('index.html links a complete bundle for every variant', async () => {
    const html = await readFile(join(DIST, 'index.html'), 'utf8');
    const meta = JSON.parse(await readFile(join(DIST, 'uiuxicons.json'), 'utf8'));
    const match = html.match(/bundles: (\{[^}]*\})/);
    expect(match, 'index.html should pass bundle URLs to uiuxInitIconTiles').not.toBeNull();
    const bundles = JSON.parse(match[1]);
    const variants = meta.variants.flatMap((v) => meta.weights.map((w) => `${v}-${w}`));
    expect(Object.keys(bundles).sort()).toEqual([...variants].sort());
    for (const variant of variants) {
      expect(bundles[variant]).toMatch(new RegExp(`^/bundles/${variant}\\.[a-f0-9]{10}\\.json$`));
      const map = JSON.parse(await readFile(join(DIST, bundles[variant].slice(1)), 'utf8'));
      for (const icon of meta.icons) {
        expect(map[icon.name], `${variant} bundle missing ${icon.name}`).toMatch(/^<svg/);
      }
    }
  });

  it('index.html has WebSite JSON-LD and Copy/View tile overlays', async () => {
    const html = await readFile(join(DIST, 'index.html'), 'utf8');
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    expect(blocks.length).toBeGreaterThanOrEqual(1);
    const types = blocks.map((b) => JSON.parse(b[1])['@type']);
    expect(types).toContain('WebSite');
    expect(html).toContain('class="icon-actions"');
  });

  describe('icon pages', () => {
    it('exist for every icon in the metadata', async () => {
      const meta = JSON.parse(await readFile(join(DIST, 'uiuxicons.json'), 'utf8'));
      expect(meta.icons.length).toBeGreaterThan(0);
      for (const icon of meta.icons) {
        expect(
          existsSync(join(DIST, 'icons', `${icon.name}.html`)),
          `missing icon page for ${icon.name}`
        ).toBe(true);
      }
    });

    it('have SEO head, actions, breadcrumb, and valid JSON-LD', async () => {
      const meta = JSON.parse(await readFile(join(DIST, 'uiuxicons.json'), 'utf8'));
      // Structure is identical across pages; sample a spread instead of all 150+.
      const sample = [
        meta.icons[0],
        meta.icons[Math.floor(meta.icons.length / 2)],
        meta.icons[meta.icons.length - 1],
      ];
      for (const icon of sample) {
        const html = await readFile(join(DIST, 'icons', `${icon.name}.html`), 'utf8');
        expect(html).toContain(`<link rel="canonical" href="https://uiuxicons.com/icons/${icon.name}">`);
        expect(html).toContain('Copy SVG');
        expect(html).toContain('Download SVG');
        expect(html).toMatch(/<a href="\/"[^>]*>All<\/a>/);
        expect(html).toContain(`/uiuxicons/line-regular/${icon.name}.svg`);
        const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
        const types = blocks.map((b) => JSON.parse(b[1])['@type']);
        expect(types).toContain('BreadcrumbList');
        expect(types).toContain('ImageObject');
      }
    });

    it('reference a per-icon OG image that exists', async () => {
      const meta = JSON.parse(await readFile(join(DIST, 'uiuxicons.json'), 'utf8'));
      const sample = [
        meta.icons[0],
        meta.icons[Math.floor(meta.icons.length / 2)],
        meta.icons[meta.icons.length - 1],
      ];
      for (const icon of sample) {
        const html = await readFile(join(DIST, 'icons', `${icon.name}.html`), 'utf8');
        expect(html).toContain(
          `<meta property="og:image" content="https://uiuxicons.com/og/icon-${icon.name}.png">`
        );
        expect(html).toContain(
          `<meta name="twitter:image" content="https://uiuxicons.com/og/icon-${icon.name}.png">`
        );
        expect(html).toMatch(/<meta property="og:image:alt" content="[^"]+ icon - UI\/UX Icons">/);
        expect(
          existsSync(join(DIST, 'og', `icon-${icon.name}.png`)),
          `missing OG image for ${icon.name}`
        ).toBe(true);
      }
    });

    it('every icon has an OG image and the PNGs are non-trivial', async () => {
      const meta = JSON.parse(await readFile(join(DIST, 'uiuxicons.json'), 'utf8'));
      for (const icon of meta.icons) {
        expect(
          existsSync(join(DIST, 'og', `icon-${icon.name}.png`)),
          `missing og/icon-${icon.name}.png`
        ).toBe(true);
      }
      const png = await readFile(join(DIST, 'og', `icon-${meta.icons[0].name}.png`));
      // PNG signature + a sanity floor: an empty/black card renders far smaller
      expect(png.subarray(0, 8)).toEqual(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
      );
      expect(png.length).toBeGreaterThan(5 * 1024);
    });

    it('use shared tiles, a single preview holder, and responsive controls', async () => {
      const meta = JSON.parse(await readFile(join(DIST, 'uiuxicons.json'), 'utf8'));
      const html = await readFile(join(DIST, 'icons', `${meta.icons[0].name}.html`), 'utf8');
      // Hero preview is one swap holder, not a stack of inlined variants
      const preview = html.match(/<div id="icon-preview"[\s\S]*?<\/div>\s*<\/div>/)[0];
      expect(preview).toContain('class="icon-svg"');
      expect(preview).not.toContain('data-variant');
      // Related icons reuse the homepage .icon-item component with hover actions
      expect(html).toContain('id="related-icons"');
      expect(html).toMatch(/<div id="related-icons"[\s\S]*?class="icon-item"/);
      expect(html).toMatch(/<div id="related-icons"[\s\S]*?class="icon-actions"/);
      // Breadcrumb is a component: the current-page crumb is the copyable
      // mono name chip, with chevron separators
      expect(html).toMatch(/<button[^>]*id="copy-name-btn"[^>]*aria-current="page"[^>]*>/);
      expect(html).toMatch(/id="copy-name-btn"[^>]*font-mono/);
      // Grids enforce a minimum tile width via auto-fill columns
      expect(html).toContain('grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))]');
      // Style/weight selects below md, button toggles at md+
      expect(html).toMatch(/<div class="mt-5 grid grid-cols-\[minmax\(0,1fr\)_minmax\(0,1fr\)_auto\] gap-3 md:hidden">\s*<select id="style-select"/);
      expect(html).toContain('id="weight-select"');
      expect(html).toContain('class="mt-5 hidden md:flex flex-wrap items-center gap-2"');
      // Color picker present in both control layouts, synced via localStorage
      expect(html.match(/class="icon-color-picker/g)?.length).toBe(2);
      // In action demo has a real, focusable search input
      expect(html).toMatch(/<input type="text" placeholder="Search\.\.\." aria-label="Example search input"/);
    });
  });

  it('sitemap.xml lists every icon page with a valid lastmod', async () => {
    const xml = await readFile(join(DIST, 'sitemap.xml'), 'utf8');
    const meta = JSON.parse(await readFile(join(DIST, 'uiuxicons.json'), 'utf8'));
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs.length).toBe(PAGES.length + meta.icons.length);
    for (const icon of meta.icons) {
      expect(locs).toContain(`https://uiuxicons.com/icons/${icon.name}`);
    }
    // Every URL carries its own lastmod, each a parseable, non-future date
    const lastmods = [...xml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1]);
    expect(lastmods.length).toBe(locs.length);
    const today = new Date().toISOString().slice(0, 10);
    for (const date of lastmods) {
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(date))).toBe(false);
      expect(date <= today).toBe(true);
    }
  });

  it('llms.txt is clean markdown with install commands and intact examples', async () => {
    const txt = await readFile(join(DIST, 'llms.txt'), 'utf8');
    // Presentational HTML is stripped whole - no tags or orphan closers leak
    // into the prose (code fences may legitimately contain divs, e.g. JSX)
    const prose = txt.replace(/```[\s\S]*?```/g, '');
    expect(prose).not.toContain('<div');
    expect(prose).not.toContain('</div>');
    expect(prose).not.toContain('<table');
    // Blank line between the header list and the first doc section
    expect(txt).toContain('- License: MIT\n\n## Introduction');
    // Install tab blocks are replaced by their npm command in a bash fence
    expect(txt).toContain('```bash\nnpm install @uiuxicons/react\n```');
    expect(txt).toContain('```bash\nnpm install @uiuxicons/vue\n```');
    expect(txt).toContain('```bash\nnpm install @uiuxicons/react-native react-native-svg\n```');
    // Fenced code examples pass through untouched (JSX div kept)
    expect(txt).toMatch(/<div>\s*<IconGear \/>/);
  });

  it('index.html ships the ranked search and URL state runtime', async () => {
    const html = await readFile(join(DIST, 'index.html'), 'utf8');
    expect(html).toContain('function scoreWord');
    expect(html).toContain('function scoreIcon');
    expect(html).toContain('function normalizeQuery');
    expect(html).toContain('function syncUrl');
    // URL params restored on load
    expect(html).toContain("params.get('q')");
    expect(html).toContain("params.get('style')");
    expect(html).toContain("params.get('weight')");
    expect(html).toContain("params.get('category')");
    // Filtering resets the scroll; typing a query leaves the selected category
    expect(html).toContain('function scrollToResults');
    expect(html).toContain("search.value.trim()) setCategory('all')");
  });

  it('og.png exists and pages reference it', async () => {
    expect(existsSync(join(DIST, 'og.png'))).toBe(true);
    const html = await readFile(join(DIST, 'index.html'), 'utf8');
    expect(html).toContain('property="og:image" content="https://uiuxicons.com/og.png"');
  });

  it('React bundles carry the "use client" directive', async () => {
    for (const file of ['index.js', 'index.cjs']) {
      const js = await readFile(
        join(ROOT, 'packages', 'react', 'dist', file),
        'utf8'
      );
      expect(js.startsWith('"use client";')).toBe(true);
    }
  });

  it('package bundles and font CSS carry an @license header', async () => {
    const version = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8')).version;
    for (const pkg of ['react', 'vue', 'react-native']) {
      for (const file of ['index.js', 'index.cjs', 'icons/gear.js']) {
        const js = await readFile(join(ROOT, 'packages', pkg, 'dist', file), 'utf8');
        expect(js).toContain(`@license @uiuxicons/${pkg} v${version} - MIT`);
      }
    }
    const css = await readFile(join(DIST, 'font', 'uiuxicons.css'), 'utf8');
    expect(css.startsWith('/*!')).toBe(true);
    expect(css).toContain(`@license @uiuxicons/core v${version} - MIT`);
  });
});
