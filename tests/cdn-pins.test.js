import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { CDN_DOCS, CDN_URL, cdnRange, pinCdnUrls } from '../scripts/cdn-pins.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const read = (file) => readFileSync(join(ROOT, file), 'utf8');

const markdown = [
  'README.md',
  ...readdirSync(join(ROOT, 'docs')).filter((f) => f.endsWith('.md')).map((f) => `docs/${f}`),
  ...readdirSync(join(ROOT, 'packages')).map((p) => `packages/${p}/README.md`),
];

describe('CDN URLs in the docs', () => {
  it.each(CDN_DOCS)('%s pins every URL to the package minor', (file) => {
    const ranges = [...read(file).matchAll(CDN_URL)].map(([, range]) => range);
    expect(ranges.length, `${file} has no CDN URL`).toBeGreaterThan(0);
    expect(ranges.filter((range) => range !== cdnRange(version))).toEqual([]);
  });

  it('are all in files the release rewrites', () => {
    const outside = markdown.filter((file) => !CDN_DOCS.includes(file) && read(file).match(CDN_URL));
    expect(outside).toEqual([]);
  });

  it('are rewritten to a new minor, whatever range they had', () => {
    const text = '@uiuxicons/core@0/svg/x.svg @uiuxicons/core@0.8/font/uiuxicons.css';
    expect(pinCdnUrls(text, '0.9')).toBe(
      '@uiuxicons/core@0.9/svg/x.svg @uiuxicons/core@0.9/font/uiuxicons.css'
    );
    expect(cdnRange('0.9.0')).toBe('0.9');
  });
});
