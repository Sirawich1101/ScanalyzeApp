const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const sharp = require(process.env.SCANALYZE_SHARP_MODULE || 'sharp');
const { alphaBounds, centeredAsset, svg } = require('./generate-brand-assets.cjs');

for (const pixels of [200, 400, 600, 1024]) {
  test(`visible mark is centered at ${pixels}px without distortion`, async () => {
    const original = await sharp(svg('#1C4A43')).resize(pixels, pixels)
      .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const centered = await (await centeredAsset('#1C4A43', undefined, 0, pixels))
      .raw().toBuffer({ resolveWithObject: true });
    const originalBounds = alphaBounds(original.data, original.info);
    const bounds = alphaBounds(centered.data, centered.info);
    assert.ok(Math.abs(bounds.left - (pixels - bounds.left - bounds.width)) <= 1);
    assert.ok(Math.abs(bounds.top - (pixels - bounds.top - bounds.height)) <= 1);
    assert.equal(bounds.width, originalBounds.width);
    assert.equal(bounds.height, originalBounds.height);
    const originalMark = await sharp(original.data, { raw: original.info })
      .extract(originalBounds).raw().toBuffer();
    const centeredMark = await sharp(centered.data, { raw: centered.info })
      .extract(bounds).raw().toBuffer();
    assert.deepEqual(centeredMark, originalMark);
  });
}

test('committed app icon has equal visible margins and an opaque cream background', async () => {
  const iconPath = path.resolve(__dirname, '../assets/images/icon.png');
  const { data, info } = await sharp(iconPath).ensureAlpha().raw()
    .toBuffer({ resolveWithObject: true });
  assert.equal(info.width, 1024);
  assert.equal(info.height, 1024);
  const mask = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += 4) {
    assert.equal(data[i + 3], 255);
    mask[i + 3] = data[i] !== 250 || data[i + 1] !== 244 || data[i + 2] !== 236 ? 255 : 0;
  }
  const bounds = alphaBounds(mask, info);
  assert.ok(Math.abs(bounds.left - (1024 - bounds.left - bounds.width)) <= 1);
  assert.ok(Math.abs(bounds.top - (1024 - bounds.top - bounds.height)) <= 1);
  const nativePath = path.resolve(__dirname,
    '../ios/scanalyze/Images.xcassets/AppIcon.appiconset/App-Icon-1024x1024@1x.png');
  if (fs.existsSync(nativePath)) {
    const native = await sharp(nativePath).ensureAlpha().raw().toBuffer();
    assert.deepEqual(native, data);
  }
});
