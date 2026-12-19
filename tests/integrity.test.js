import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { findUnsafeContent, findDisallowedElements } from '../scripts/svg-safety.js';
import { ICON_NAME_RE } from '../scripts/icon-names.js';
import { findMetaProblems } from '../scripts/meta-validation.js';
import { VARIANTS, WEIGHTS } from '../scripts/optimize.js';

// Pre-build integrity checks for the icon sources and committed metadata.
// These run without a build, so a broken icon set fails fast in CI and locally.

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const EXPORTS = join(ROOT, 'exports');

function iconNamesIn(variant, weight) {
  return readdirSync(join(EXPORTS, variant, weight))
    .filter((f) => f.endsWith('.svg'))
    .map((f) => f.replace(/\.svg$/, ''))
    .sort();
}

const referenceNames = iconNamesIn('line', 'regular');
const meta = JSON.parse(readFileSync(join(ROOT, 'icons.meta.json'), 'utf8'));
const codepoints = JSON.parse(
  readFileSync(join(ROOT, 'icons.codepoints.json'), 'utf8')
);

describe('exports folder parity', () => {
  it('has a non-empty icon set', () => {
    expect(referenceNames.length).toBeGreaterThan(0);
  });

  for (const variant of VARIANTS) {
    for (const weight of WEIGHTS) {
      it(`${variant}/${weight} matches the reference icon set`, () => {
        expect(iconNamesIn(variant, weight)).toEqual(referenceNames);
      });
    }
  }
});

describe('metadata sync', () => {
  it('icons.meta.json matches exports exactly', () => {
    const metaNames = meta.icons.map((i) => i.name).sort();
    expect(metaNames).toEqual(referenceNames);
  });

  it('icons.meta.json has no duplicate names', () => {
    const names = meta.icons.map((i) => i.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('icons.codepoints.json matches exports exactly', () => {
    expect(Object.keys(codepoints).sort()).toEqual(referenceNames);
  });

  it('every export icon name matches the safe charset ^[a-z0-9-]+$', () => {
    const offenders = referenceNames.filter((name) => !ICON_NAME_RE.test(name));
    expect(offenders).toEqual([]);
  });

  it('icons.meta.json conforms to its schema (name pattern, category enum, tags)', () => {
    expect(findMetaProblems(meta.icons)).toEqual([]);
  });
});

describe('codepoint stability contract', () => {
  it('every codepoint is unique (no glyph collisions)', () => {
    const values = Object.values(codepoints);
    expect(new Set(values).size).toBe(values.length);
  });

  it('codepoints stay in the private use area (U+E001 and up)', () => {
    for (const [name, cp] of Object.entries(codepoints)) {
      expect(cp, `codepoint for "${name}"`).toBeGreaterThanOrEqual(0xe001);
      expect(cp, `codepoint for "${name}"`).toBeLessThanOrEqual(0xf8ff);
    }
  });
});

describe('source SVG sanity', () => {
  for (const variant of VARIANTS) {
    for (const weight of WEIGHTS) {
      it(`${variant}/${weight} SVGs are well-formed 24x24`, () => {
        for (const name of referenceNames) {
          const svg = readFileSync(
            join(EXPORTS, variant, weight, `${name}.svg`),
            'utf8'
          ).trim();
          const label = `${variant}/${weight}/${name}.svg`;
          expect(svg.startsWith('<svg'), `${label} starts with <svg`).toBe(true);
          expect(svg.endsWith('</svg>'), `${label} ends with </svg>`).toBe(true);
          expect(svg, label).toContain('viewBox="0 0 24 24"');
        }
      });
    }
  }
});

describe('source SVG active-content safety', () => {
  for (const variant of VARIANTS) {
    for (const weight of WEIGHTS) {
      it(`${variant}/${weight} SVGs contain no scripts, event handlers, or unsafe URLs`, () => {
        const offenders = [];
        for (const name of referenceNames) {
          const svg = readFileSync(
            join(EXPORTS, variant, weight, `${name}.svg`),
            'utf8'
          );
          const hits = findUnsafeContent(svg);
          if (hits.length > 0) {
            offenders.push(`${variant}/${weight}/${name}.svg: ${hits.join(', ')}`);
          }
        }
        expect(offenders).toEqual([]);
      });

      it(`${variant}/${weight} SVGs use only allowlisted elements`, () => {
        const offenders = [];
        for (const name of referenceNames) {
          const svg = readFileSync(
            join(EXPORTS, variant, weight, `${name}.svg`),
            'utf8'
          );
          const bad = findDisallowedElements(svg);
          if (bad.length > 0) {
            offenders.push(`${variant}/${weight}/${name}.svg: ${bad.join(', ')}`);
          }
        }
        expect(offenders).toEqual([]);
      });
    }
  }
});
