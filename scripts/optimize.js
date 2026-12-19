import { readFile, writeFile, mkdir, readdir } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';
import { optimize } from 'svgo';
import svgoConfig, { transformToCurrentColor } from '../svgo.config.js';
import { assertSvgSafe, assertAllowedSvgElements } from './svg-safety.js';
import { assertSafeIconName } from './icon-names.js';

export const VARIANTS = ['line', 'duotone', 'solid'];
export const WEIGHTS = ['light', 'regular', 'bold'];

async function optimizeSvg(inputPath, outputPath, variant) {
  const content = await readFile(inputPath, 'utf8');
  // Fail closed on raw input before SVGO runs, then again on the final output.
  assertSvgSafe(content, inputPath);
  const result = optimize(content, { path: inputPath, ...svgoConfig });

  if (!result.data || typeof result.data !== 'string') {
    throw new Error(`SVGO produced empty output for ${inputPath}`);
  }

  const transformed = transformToCurrentColor(result.data, variant);
  assertSvgSafe(transformed, outputPath);
  // The optimized output is inlined into the site HTML and bundled in the ZIP,
  // so enforce the same element allowlist the React/Vue codegen applies.
  assertAllowedSvgElements(transformed, outputPath);

  await mkdir(join(outputPath, '..'), { recursive: true });
  await writeFile(outputPath, transformed);
  
  return content.length - transformed.length;
}

async function processVariant(exportsDir, distDir, variant, weight) {
  const inputDir = join(exportsDir, variant, weight);
  const outputDir = join(distDir, 'uiuxicons', `${variant}-${weight}`);
  
  if (!existsSync(inputDir)) return { count: 0, saved: 0 };
  if (!existsSync(outputDir)) await mkdir(outputDir, { recursive: true });
  
  const files = (await readdir(inputDir)).filter(f => f.endsWith('.svg'));
  let saved = 0;
  
  for (const file of files) {
    // Reject unsafe filenames before they reach any path/codegen/CSS.
    assertSafeIconName(file.replace(/\.svg$/, ''));
    saved += await optimizeSvg(join(inputDir, file), join(outputDir, file), variant);
  }
  
  return { count: files.length, saved };
}

export async function optimizeAll(exportsDir, distDir) {
  let totalSaved = 0;
  let totalIcons = 0;
  
  for (const variant of VARIANTS) {
    for (const weight of WEIGHTS) {
      const { count, saved } = await processVariant(exportsDir, distDir, variant, weight);
      if (count > 0) {
        totalSaved += saved;
        totalIcons = Math.max(totalIcons, count);
        console.log(`  ${variant}-${weight}: ${count} icons`);
      }
    }
  }
  
  console.log(`  Saved ${(totalSaved / 1024).toFixed(1)}KB`);
  return totalIcons;
}
