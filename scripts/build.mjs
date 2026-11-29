import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const jsFilesToCheck = [
  'server.js',
  'js/core.js',
  'js/pixels.js',
  'js/scenery.js',
  'js/audio.js',
  'js/pets.js',
  'js/devices.js',
  'js/qrcode.js',
  'js/app.js',
];

for (const rel of jsFilesToCheck) {
  execFileSync(process.execPath, ['--check', path.join(rootDir, rel)], { stdio: 'inherit' });
}

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

const filesToCopy = [
  'index.html',
  'partner.html',
  'manifest.webmanifest',
  'sw.js',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
];

const dirsToCopy = ['icons', 'styles', 'js'];

for (const file of filesToCopy) {
  const src = path.join(rootDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(distDir, file));
  }
}

for (const dir of dirsToCopy) {
  const src = path.join(rootDir, dir);
  if (fs.existsSync(src)) {
    fs.cpSync(src, path.join(distDir, dir), { recursive: true });
  }
}

const requiredOutputs = [
  'index.html',
  'partner.html',
  'manifest.webmanifest',
  'sw.js',
  'styles/eighty.css',
  'js/app.js',
];

for (const rel of requiredOutputs) {
  if (!fs.existsSync(path.join(distDir, rel))) {
    throw new Error(`Build output missing required file: dist/${rel}`);
  }
}

console.log('Built static Eighty bundle into dist/');
