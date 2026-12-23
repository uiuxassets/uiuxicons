#!/usr/bin/env node

/**
 * Release helper: bumps the root and all package versions in lockstep, pins
 * the docs' CDN URLs to the new minor, records a changelog entry, rebuilds at
 * the new version, commits, and creates the version tag.
 *
 * Usage: npm run release -- patch|minor|major
 *
 * Pushing the tag (the actual publish trigger) stays manual:
 *   git push origin main vX.Y.Z
 */

import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync } from 'fs';
import { readFile, writeFile, appendFile } from 'fs/promises';
import { execSync, execFileSync } from 'child_process';
import { CDN_DOCS, cdnRange, pinCdnUrls } from './cdn-pins.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

const PACKAGE_FILES = [
  'package.json',
  'packages/core/package.json',
  'packages/react/package.json',
  'packages/vue/package.json',
  'packages/react-native/package.json',
];

function run(cmd) {
  return execSync(cmd, { cwd: ROOT, stdio: 'pipe' }).toString().trim();
}

// Run a binary without a shell so arguments (e.g. tag names) can never be
// interpreted as shell syntax.
function runFile(file, args, opts = {}) {
  return execFileSync(file, args, { cwd: ROOT, ...opts });
}

function bump(version, kind) {
  const [major, minor, patch] = version.split('.').map(Number);
  if (kind === 'major') return `${major + 1}.0.0`;
  if (kind === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

async function release() {
  const kind = process.argv[2];
  if (!['patch', 'minor', 'major'].includes(kind)) {
    console.error('Usage: npm run release -- patch|minor|major');
    process.exit(1);
  }

  if (run('git status --porcelain') !== '') {
    console.error('Working tree is not clean. Commit or stash changes first.');
    process.exit(1);
  }

  // Full build regenerates packages/*/src icons and codepoints from exports/,
  // so a release can never be tagged from stale codegen or unsynced metadata.
  console.log('  Running full build...');
  execSync('npm run build', { cwd: ROOT, stdio: 'inherit' });

  if (run('git status --porcelain') !== '') {
    console.error(
      'The build changed tracked files (stale generated sources or codepoints).\n' +
        'Review the changes, commit them, and run the release again.'
    );
    process.exit(1);
  }

  const pkgs = await Promise.all(
    PACKAGE_FILES.map(async (file) => ({
      file,
      json: JSON.parse(await readFile(join(ROOT, file), 'utf8')),
    }))
  );

  const versions = new Set(pkgs.map((p) => p.json.version));
  if (versions.size !== 1) {
    console.error(`Version drift detected: ${[...versions].join(', ')}`);
    process.exit(1);
  }

  const current = pkgs[0].json.version;
  const next = bump(current, kind);
  const tag = `v${next}`;

  console.log(`\nReleasing ${current} -> ${next}`);

  console.log('  Running checks and tests...');
  execSync('npm test', { cwd: ROOT, stdio: 'inherit' });

  for (const { file, json } of pkgs) {
    json.version = next;
    await writeFile(
      join(ROOT, file),
      JSON.stringify(json, null, 2) + '\n'
    );
  }
  // Keep the lockfile's workspace versions in sync
  execSync('npm install --package-lock-only', { cwd: ROOT, stdio: 'pipe' });

  for (const file of CDN_DOCS) {
    const path = join(ROOT, file);
    await writeFile(path, pinCdnUrls(await readFile(path, 'utf8'), cdnRange(next)));
  }

  const today = new Date().toISOString().slice(0, 10);
  const entryFile = join(ROOT, 'changelog', `${today}.txt`);
  const meta = JSON.parse(await readFile(join(ROOT, 'icons.meta.json'), 'utf8'));
  const line = `Released ${tag}: @uiuxicons/core, @uiuxicons/react, @uiuxicons/react-native, and @uiuxicons/vue at ${next}, ${meta.icons.length} icons.\n`;
  if (existsSync(entryFile)) {
    await appendFile(entryFile, line);
  } else {
    await writeFile(entryFile, line);
  }

  // The first build ran at the old version, which the bundles and font CSS carry
  // in their license headers. Nothing is committed or tagged until this passes.
  console.log(`  Building and testing ${tag}...`);
  try {
    execSync('npm run build', { cwd: ROOT, stdio: 'inherit' });
    execSync('npm test', { cwd: ROOT, stdio: 'inherit' });
  } catch (err) {
    console.error(
      `\n${tag} is not committed or tagged, but the version files and changelog are changed.\n` +
        'See them with `git status`, and undo them before running the release again.'
    );
    throw err;
  }

  runFile('git', ['add', '-A'], { stdio: 'inherit' });
  runFile('git', ['commit', '-m', `Release ${tag}`], { stdio: 'inherit' });
  runFile('git', ['tag', tag], { stdio: 'inherit' });

  console.log(`\nDone. Publish with:\n  git push origin main ${tag}\n`);
}

release().catch((err) => {
  console.error('Release failed:', err.message);
  process.exit(1);
});
