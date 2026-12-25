import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');

test('dist/index.html exists and uses relative paths safe for GitHub Pages subpath hosting', () => {
  const entry = path.join(distDir, 'index.html');
  assert.ok(fs.existsSync(entry), 'Expected dist/index.html to exist after build');

  const html = fs.readFileSync(entry, 'utf8');
  assert.match(html, /<html/i, 'Entry HTML must contain <html> tag');
  assert.match(html, /<title>[^<]+<\/title>/i, 'Entry HTML must have a non-empty <title>');
  assert.doesNotMatch(
    html,
    /(?:src|href)=["']\/assets\//i,
    'Built HTML must not use root-absolute /assets/ paths that break on GitHub Pages subpath',
  );
});

test('PWA manifest, service worker, offline page, and icons exist and are valid', () => {
  const manifestPath = path.join(distDir, 'manifest.webmanifest');
  const swPath = path.join(distDir, 'sw.js');
  const offlinePath = path.join(distDir, 'offline.html');

  assert.ok(fs.existsSync(manifestPath), 'Expected dist/manifest.webmanifest to exist');
  assert.ok(fs.existsSync(swPath), 'Expected dist/sw.js to exist');
  assert.ok(fs.existsSync(offlinePath), 'Expected dist/offline.html to exist');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.ok(manifest.name, 'Manifest must have a name');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3, 'Manifest must include 192/512/maskable icons');
  for (const icon of manifest.icons) {
    const iconFile = path.join(distDir, icon.src.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(iconFile), `Expected PWA icon file to exist: ${icon.src}`);
  }
});
