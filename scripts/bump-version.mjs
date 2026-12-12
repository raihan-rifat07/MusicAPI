#!/usr/bin/env node
// Bump the app version everywhere from the single source: version.json.
//
// Usage:
//   node scripts/bump-version.mjs 4.1.0            set an exact version
//   node scripts/bump-version.mjs patch|minor|major
//   node scripts/bump-version.mjs 4.1.0 --min 4.0.0
//        also raise minVersion (older installs get a blocking prompt)
//
// Updates (each guarded — missing files are skipped, so this works
// before apps/desktop or apps/mobile exist):
//   version.json, frontend/package.json,
//   apps/desktop/package.json, apps/desktop/src-tauri/tauri.conf.json,
//   apps/desktop/src-tauri/Cargo.toml, apps/mobile/package.json,
//   apps/mobile/android/app/build.gradle (versionName + versionCode)

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SEMVER = /^\d+\.\d+\.\d+$/;

export function versionCode(version) {
  const [major, minor, patch] = version.split('.').map(Number);
  return major * 10000 + minor * 100 + patch;
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function writeJson(path, data) {
  writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
}

/** Set `version` in a JSON file if it exists. Returns true if touched. */
function bumpJson(relPath, version) {
  const path = join(root, relPath);
  if (!existsSync(path)) return false;
  const data = readJson(path);
  data.version = version;
  writeJson(path, data);
  return true;
}

function bumpCargo(relPath, version) {
  const path = join(root, relPath);
  if (!existsSync(path)) return false;
  const text = readFileSync(path, 'utf8');
  // Only the [package] version: the first `version = "..."` in the file.
  const next = text.replace(/^version\s*=\s*"[^"]*"/m, `version = "${version}"`);
  if (next === text) return false;
  writeFileSync(path, next);
  return true;
}

function bumpGradle(relPath, version) {
  const path = join(root, relPath);
  if (!existsSync(path)) return false;
  let text = readFileSync(path, 'utf8');
  const before = text;
  text = text.replace(/versionName\s+"[^"]*"/, `versionName "${version}"`);
  text = text.replace(/versionCode\s+\d+/, `versionCode ${versionCode(version)}`);
  if (text === before) return false;
  writeFileSync(path, text);
  return true;
}

function nextVersion(current, arg) {
  if (SEMVER.test(arg)) return arg;
  const [major, minor, patch] = current.split('.').map(Number);
  if (arg === 'major') return `${major + 1}.0.0`;
  if (arg === 'minor') return `${major}.${minor + 1}.0`;
  if (arg === 'patch') return `${major}.${minor}.${patch + 1}`;
  throw new Error(`Expected x.y.z, patch, minor or major — got "${arg}"`);
}

function main(argv) {
  const args = argv.slice(2);
  const minIdx = args.indexOf('--min');
  const minVersion = minIdx >= 0 ? args[minIdx + 1] : null;
  if (minIdx >= 0) args.splice(minIdx, 2);
  if (args.length !== 1 || (minVersion && !SEMVER.test(minVersion))) {
    console.error(
      'Usage: node scripts/bump-version.mjs <x.y.z|patch|minor|major> [--min x.y.z]');
    process.exit(1);
  }

  const versionPath = join(root, 'version.json');
  const current = existsSync(versionPath)
    ? readJson(versionPath)
    : { version: '0.0.0', minVersion: '0.0.0' };
  const version = nextVersion(current.version, args[0]);

  const touched = [];
  const record = (relPath, done) => { if (done) touched.push(relPath); };

  writeJson(versionPath, {
    version,
    minVersion: minVersion || current.minVersion || version,
  });
  touched.push('version.json');

  record('frontend/package.json', bumpJson('frontend/package.json', version));
  record('apps/desktop/package.json',
    bumpJson('apps/desktop/package.json', version));
  record('apps/desktop/src-tauri/tauri.conf.json',
    bumpJson('apps/desktop/src-tauri/tauri.conf.json', version));
  record('apps/desktop/tauri.conf.json',
    bumpJson('apps/desktop/tauri.conf.json', version));
  record('apps/desktop/src-tauri/Cargo.toml',
    bumpCargo('apps/desktop/src-tauri/Cargo.toml', version));
  record('apps/mobile/package.json',
    bumpJson('apps/mobile/package.json', version));
  record('apps/mobile/android/app/build.gradle',
    bumpGradle('apps/mobile/android/app/build.gradle', version));

  console.log(`MusicAPI ${current.version} -> ${version}` +
    ` (minVersion ${minVersion || current.minVersion || version},` +
    ` Android versionCode ${versionCode(version)})`);
  for (const file of touched) console.log(`  updated ${file}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv);
}
