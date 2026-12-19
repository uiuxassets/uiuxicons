import { describe, it, expect } from 'vitest';
import { existsSync } from 'fs';
import { readFile, readdir } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { findUnsafeContent, findDisallowedElements } from '../scripts/svg-safety.js';
import { VARIANTS, WEIGHTS } from '../scripts/optimize.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DIST = join(ROOT, 'dist');

const hasDist = existsSync(DIST);
const COMBINATIONS = VARIANTS.flatMap((variant) => WEIGHTS.map((weight) => `${variant}-${weight}`));

describe.skipIf(!hasDist)('build output', () => {
  it('dist/uiuxicons.json exists and has icons', async () => {
    const raw = await readFile(join(DIST, 'uiuxicons.json'), 'utf8');
    const meta = JSON.parse(raw);
    expect(Array.isArray(meta.icons)).toBe(true);
    expect(meta.icons.length).toBeGreaterThan(0);
    expect(meta.total).toBe(meta.icons.length);
    expect(meta.variants).toEqual(VARIANTS);
    expect(meta.weights).toEqual(WEIGHTS);
    expect(meta.styles).toBeUndefined();
    expect(meta.icons.filter((icon) => 'variants' in icon)).toEqual([]);
  });

  it('every icon has a file for every variant and weight', async () => {
    const meta = JSON.parse(await readFile(join(DIST, 'uiuxicons.json'), 'utf8'));
    const missing = [];
    for (const icon of meta.icons) {
      for (const combination of COMBINATIONS) {
        const svgPath = join(DIST, 'uiuxicons', combination, `${icon.name}.svg`);
        if (!existsSync(svgPath)) missing.push(svgPath);
      }
    }
    expect(missing).toEqual([]);
  });

  it('all optimized SVGs contain currentColor', async () => {
    const meta = JSON.parse(await readFile(join(DIST, 'uiuxicons.json'), 'utf8'));
    const failures = [];
    for (const icon of meta.icons) {
      const svgPath = join(DIST, 'uiuxicons', 'line-regular', `${icon.name}.svg`);
      if (!existsSync(svgPath)) continue;
      const content = await readFile(svgPath, 'utf8');
      if (!content.includes('currentColor')) {
        failures.push(icon.name);
      }
    }
    expect(failures).toEqual([]);
  });

  it('duotone SVGs contain the accent CSS variable', async () => {
    const meta = JSON.parse(await readFile(join(DIST, 'uiuxicons.json'), 'utf8'));
    const failures = [];
    for (const icon of meta.icons) {
      const svgPath = join(DIST, 'uiuxicons', 'duotone-regular', `${icon.name}.svg`);
      if (!existsSync(svgPath)) continue;
      const content = await readFile(svgPath, 'utf8');
      if (!content.includes('var(--uiux-color-icon-accent, currentColor)')) {
        failures.push(icon.name);
      }
    }
    expect(failures).toEqual([]);
  });

  it('font CSS exists and contains @font-face', async () => {
    const css = await readFile(join(DIST, 'font', 'uiuxicons.css'), 'utf8');
    expect(css).toContain('@font-face');
    expect(css).toContain('.uiux-icon {');
  });

  it('font CSS has only the uiux-icon classes and the variant and weight attributes', async () => {
    const css = await readFile(join(DIST, 'font', 'uiuxicons.css'), 'utf8');
    const selectors = css.match(/^[^\s@/*}][^{]*(?= \{)/gm);
    const allowed = /^\.uiux-icon(::before|\[data-uiux-(variant|weight)="[a-z]+"\]|\.uiux-icon-[a-z0-9-]+::before)?$/;
    expect(selectors.filter((selector) => !allowed.test(selector))).toEqual([]);
    for (const variant of VARIANTS) expect(css).toContain(`.uiux-icon[data-uiux-variant="${variant}"] {`);
    for (const weight of WEIGHTS) expect(css).toContain(`.uiux-icon[data-uiux-weight="${weight}"] {`);
    expect(css).not.toMatch(/\.uiuxicon\b|\.uiux-(line|duotone|solid|light|regular|bold)\b/);
  });

  it('font CSS gives the bare class the Line variant at regular weight', async () => {
    const css = await readFile(join(DIST, 'font', 'uiuxicons.css'), 'utf8');
    const base = css.match(/^\.uiux-icon \{\n([^}]*)\}/m)?.[1] ?? '';
    expect(base).toContain('font-family: "UIUX Icons Line", monospace;');
    expect(base).toContain('font-weight: 400;');
  });

  it('font CSS gives every icon a uiux-icon-{name} glyph class', async () => {
    const css = await readFile(join(DIST, 'font', 'uiuxicons.css'), 'utf8');
    const meta = JSON.parse(await readFile(join(DIST, 'uiuxicons.json'), 'utf8'));
    const missing = meta.icons.filter((icon) => !css.includes(`.uiux-icon.uiux-icon-${icon.name}::before {`));
    expect(missing.map((icon) => icon.name)).toEqual([]);
  });

  it('codepoints.json exists and has entries', async () => {
    const raw = await readFile(join(DIST, 'font', 'codepoints.json'), 'utf8');
    const codepoints = JSON.parse(raw);
    expect(Object.keys(codepoints).length).toBeGreaterThan(0);
  });

  it('font files exist for each variant', async () => {
    for (const variant of VARIANTS) {
      const dir = join(DIST, 'font', variant);
      expect(existsSync(dir)).toBe(true);
      const files = await readdir(dir);
      const woff2 = files.filter(f => f.endsWith('.woff2'));
      expect(woff2.length).toBeGreaterThan(0);
    }
  });

  it('ZIP download exists', () => {
    expect(existsSync(join(DIST, 'downloads', 'uiuxicons.zip'))).toBe(true);
  });

  it('no optimized SVG contains active/unsafe content', async () => {
    // These SVGs are inlined into the site HTML, bundled in the ZIP, and
    // compiled into the npm packages, so they must be free of scripts,
    // event handlers, and unsafe URLs.
    const baseDir = join(DIST, 'uiuxicons');
    const offenders = [];
    const variants = await readdir(baseDir);
    for (const variant of variants) {
      const variantDir = join(baseDir, variant);
      const files = (await readdir(variantDir)).filter((f) => f.endsWith('.svg'));
      for (const file of files) {
        const content = await readFile(join(variantDir, file), 'utf8');
        const hits = findUnsafeContent(content);
        if (hits.length > 0) {
          offenders.push(`${variant}/${file}: ${hits.join(', ')}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('no optimized SVG contains disallowed elements', async () => {
    const baseDir = join(DIST, 'uiuxicons');
    const offenders = [];
    const variants = await readdir(baseDir);
    for (const variant of variants) {
      const variantDir = join(baseDir, variant);
      const files = (await readdir(variantDir)).filter((f) => f.endsWith('.svg'));
      for (const file of files) {
        const content = await readFile(join(variantDir, file), 'utf8');
        const bad = findDisallowedElements(content);
        if (bad.length > 0) {
          offenders.push(`${variant}/${file}: ${bad.join(', ')}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('index.html exists', () => {
    expect(existsSync(join(DIST, 'index.html'))).toBe(true);
  });

  it('core package has the full SVG set for every variant', async () => {
    const meta = JSON.parse(await readFile(join(DIST, 'uiuxicons.json'), 'utf8'));
    const coreDir = join(ROOT, 'packages', 'core', 'svg');
    expect(existsSync(coreDir)).toBe(true);
    const missing = [];
    for (const icon of meta.icons) {
      for (const combination of COMBINATIONS) {
        const svgPath = join(coreDir, combination, `${icon.name}.svg`);
        if (!existsSync(svgPath)) missing.push(`${combination}/${icon.name}.svg`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('core package has font files, CSS, and codepoints', async () => {
    const fontDir = join(ROOT, 'packages', 'core', 'font');
    for (const variant of VARIANTS) {
      const files = await readdir(join(fontDir, variant));
      expect(files.filter((f) => f.endsWith('.woff2')).length).toBeGreaterThan(0);
    }
    const css = await readFile(join(fontDir, 'uiuxicons.css'), 'utf8');
    expect(css).toContain('@font-face');
    const codepoints = JSON.parse(
      await readFile(join(ROOT, 'packages', 'core', 'codepoints.json'), 'utf8')
    );
    expect(Object.keys(codepoints).length).toBeGreaterThan(0);
  });

  it('core package metadata matches dist metadata', async () => {
    const distMeta = JSON.parse(await readFile(join(DIST, 'uiuxicons.json'), 'utf8'));
    const coreMeta = JSON.parse(
      await readFile(join(ROOT, 'packages', 'core', 'uiuxicons.json'), 'utf8')
    );
    expect(coreMeta.total).toBe(distMeta.total);
    expect(coreMeta.version).toBe(distMeta.version);
  });

  it('React package dist exists', () => {
    expect(existsSync(join(ROOT, 'packages', 'react', 'dist', 'index.js'))).toBe(true);
    expect(existsSync(join(ROOT, 'packages', 'react', 'dist', 'index.cjs'))).toBe(true);
    expect(existsSync(join(ROOT, 'packages', 'react', 'dist', 'index.d.ts'))).toBe(true);
  });

  it('Vue package dist exists', () => {
    expect(existsSync(join(ROOT, 'packages', 'vue', 'dist', 'index.js'))).toBe(true);
    expect(existsSync(join(ROOT, 'packages', 'vue', 'dist', 'index.cjs'))).toBe(true);
    expect(existsSync(join(ROOT, 'packages', 'vue', 'dist', 'index.d.ts'))).toBe(true);
  });

  it('React Native package dist exists', () => {
    expect(existsSync(join(ROOT, 'packages', 'react-native', 'dist', 'index.js'))).toBe(true);
    expect(existsSync(join(ROOT, 'packages', 'react-native', 'dist', 'index.cjs'))).toBe(true);
    expect(existsSync(join(ROOT, 'packages', 'react-native', 'dist', 'index.d.ts'))).toBe(true);
  });

  it('React Native duotone accents are a prop, not a CSS variable', async () => {
    const js = await readFile(join(ROOT, 'packages', 'react-native', 'dist', 'icons', 'gear.js'), 'utf8');
    expect(js).not.toContain('var(');
    expect(js).toContain('fill: accent');
  });
});
