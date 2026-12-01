#!/usr/bin/env node
/**
 * Build-time minification for MusicAPI static assets.
 *
 * Minifies every file under static/js/ (terser) and static/css/
 * (clean-css) IN PLACE, with no sourcemaps. Run during the Docker
 * build (see Dockerfile, "assets" stage) so the deployed service
 * only ever serves minified bundles — the readable source stays in
 * the repo for maintenance and is never committed minified-over.
 *
 * Usage: node scripts/minify.js [repo-root]   (default: repo root)
 *
 * Safety notes:
 * - Terser mangles only local names; top-level names are kept, because
 *   the classic <script> files share globals with each other
 *   (e.g. app.js <-> lw-player.js). No `toplevel` mangling.
 * - clean-css runs at level 1 only (no rule restructuring); remote
 *   Google Fonts @imports are left untouched.
 * - Fails loudly (non-zero exit) if any file fails to minify or
 *   produces empty output, so a broken build never ships.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { minify } = require("terser");
const CleanCSS = require("clean-css");

const ROOT = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const JS_DIR = path.join(ROOT, "static", "js");
const CSS_DIR = path.join(ROOT, "static", "css");

async function minifyJs(file) {
  const src = fs.readFileSync(file, "utf8");
  const out = await minify(src, {
    compress: {},
    mangle: {}, // top-level names preserved (shared globals across scripts)
    format: { comments: false },
    sourceMap: false,
  });
  if (out.error) throw new Error(`${file}: ${out.error}`);
  if (!out.code || !out.code.trim()) throw new Error(`${file}: empty output`);
  return out.code;
}

function minifyCss(file) {
  const src = fs.readFileSync(file, "utf8");
  const out = new CleanCSS({ level: 1 }).minify(src);
  if (out.errors && out.errors.length) {
    throw new Error(`${file}: ${out.errors.join("; ")}`);
  }
  if (out.warnings && out.warnings.length) {
    for (const w of out.warnings) console.warn(`  warn ${file}: ${w}`);
  }
  if (!out.styles || !out.styles.trim()) {
    throw new Error(`${file}: empty output`);
  }
  // clean-css keeps newlines inside linear() easing stops (e.g. the
  // sileo spring curve). Collapse those so output is a single line.
  // Only newlines inside linear(...) are touched — stops are comma
  // separated, so joining lines cannot change the meaning.
  const css = out.styles.replace(/linear\([^;{}]*\)/g, (m) =>
    m.replace(/\s*\n\s*/g, "")
  );
  return css;
}

async function main() {
  let totalBefore = 0;
  let totalAfter = 0;

  for (const name of fs.readdirSync(JS_DIR).sort()) {
    if (!name.endsWith(".js")) continue;
    const file = path.join(JS_DIR, name);
    const before = fs.statSync(file).size;
    const code = await minifyJs(file);
    fs.writeFileSync(file, code);
    const after = Buffer.byteLength(code);
    totalBefore += before;
    totalAfter += after;
    console.log(`  js  ${name}: ${before} -> ${after} bytes`);
  }

  for (const name of fs.readdirSync(CSS_DIR).sort()) {
    if (!name.endsWith(".css")) continue;
    const file = path.join(CSS_DIR, name);
    const before = fs.statSync(file).size;
    const css = minifyCss(file);
    fs.writeFileSync(file, css);
    const after = Buffer.byteLength(css);
    totalBefore += before;
    totalAfter += after;
    console.log(`  css ${name}: ${before} -> ${after} bytes`);
  }

  console.log(
    `minified static assets: ${totalBefore} -> ${totalAfter} bytes ` +
      `(${Math.round((1 - totalAfter / totalBefore) * 100)}% smaller)`
  );
}

main().catch((err) => {
  console.error(`minify failed: ${err.message}`);
  process.exit(1);
});
