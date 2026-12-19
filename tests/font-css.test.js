import { describe, it, expect } from 'vitest';
import { fontFamilyName } from '../scripts/font-css.js';

describe('fontFamilyName', () => {
  it('returns human-readable family for the line variant', () => {
    expect(fontFamilyName('line')).toBe('UIUX Icons Line');
  });

  it('returns human-readable family for the duotone variant', () => {
    expect(fontFamilyName('duotone')).toBe('UIUX Icons Duotone');
  });

  it('returns human-readable family for the solid variant', () => {
    expect(fontFamilyName('solid')).toBe('UIUX Icons Solid');
  });
});
