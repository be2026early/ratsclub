// Packs the whole app into one HTML file: node build.mjs
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const root = execSync('npm root -g').toString().trim();
let esbuild;
try { esbuild = require('esbuild'); } catch { esbuild = require(fs.realpathSync(root + '/tsx') + '/../esbuild'); }
const r = await esbuild.build({ entryPoints: ['src/main.tsx'], bundle: true, minify: true, write: false, jsx: 'automatic',
  loader: { '.webp': 'dataurl' }, define: { 'process.env.NODE_ENV': '"production"' }, nodePaths: [root], format: 'iife' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const page = `<title>Rats Club</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Graduate&display=swap">
<style>${fs.readFileSync('src/styles.css', 'utf8')}</style>
<div id="root"></div>
<script>${js}</script>`;
fs.writeFileSync('dist/rats-club.html', page);
fs.writeFileSync('dist/index.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>${page}</body></html>`);
console.log('built', Math.round(page.length / 1024), 'KB');
