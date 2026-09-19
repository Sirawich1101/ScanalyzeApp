const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('patched xcode UUID dependency preserves project ID generation', () => {
  const project = require('xcode').project('compatibility-test.pbxproj');
  project.hash = { project: { objects: {} } };
  const ids = new Set(Array.from({ length: 100 }, () => project.generateUuid()));
  assert.equal(ids.size, 100);
  for (const id of ids) assert.match(id, /^[A-F0-9]{24}$/);
});

test('patched Metro reads the application PNG asset', () => {
  const { getAssetSize } = require('metro/private/Assets');
  const file = path.join(__dirname, '../assets/images/icon.png');
  const size = getAssetSize('png', fs.readFileSync(file), file);
  assert.ok(size.width > 0 && size.height > 0);
});
