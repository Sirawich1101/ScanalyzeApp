// Deterministic rasterization of the SAME vector used by components/ui/Logo.tsx.
// Usage: SCANALYZE_SHARP_MODULE=/absolute/path/to/sharp node scripts/generate-brand-assets.cjs
// No model-generated approximation of the logo and no runtime dependency added.
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const vm = require('node:vm');
const sharp = require(process.env.SCANALYZE_SHARP_MODULE || 'sharp');
const project = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(project, 'components/ui/customIconData.generated.ts'), 'utf8');
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const exportsObject = {};
vm.runInNewContext(code, { exports: exportsObject });
const mark = exportsObject.logoIcon;

function svg(primary, background, inset = 0) {
  const children = mark.children.map(({ tag, attrs }) => {
    const values = Object.entries(attrs).map(([key, value]) => `${key}="${value === 'var(--b700)' ? primary : value === 'var(--mint)' ? '#57BFA8' : value}"`).join(' ');
    return `<${tag} ${values}/>`;
  }).join('');
  const backdrop = background ? `<rect width="44" height="44" fill="${background}"/>` : '';
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 44 44" fill="none">${backdrop}<g transform="translate(${inset} ${inset}) scale(${(44 - 2 * inset) / 44})">${children}</g></svg>`);
}

function alphaBounds(data, { width, height, channels }) {
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * channels + channels - 1] === 0) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  }
  if (right < left || bottom < top) throw new Error('The Scanalyze mark is empty.');
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

async function centeredAsset(primary, background, inset = 0, pixels = 1024) {
  // The source's 44 x 44 viewBox has asymmetric whitespace. Center the painted
  // mark (including its handle), not the viewBox, without changing its scale.
  const { data, info } = await sharp(svg(primary, undefined, inset))
    .resize(pixels, pixels).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const bounds = alphaBounds(data, info);
  const left = Math.floor((pixels - bounds.width) / 2);
  const top = Math.floor((pixels - bounds.height) / 2);
  const centered = sharp(data, { raw: info }).extract(bounds).extend({
    left, top,
    right: pixels - bounds.width - left,
    bottom: pixels - bounds.height - top,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  }).png();
  if (!background) return centered;
  // Flatten in a second pipeline so the newly extended border is opaque too.
  return sharp(await centered.toBuffer()).flatten({ background }).ensureAlpha().png();
}

async function generate() {
  const images = path.join(project, 'assets/images');
  await (await centeredAsset('#1C4A43')).toFile(path.join(images, 'splash-icon.png'));
  await (await centeredAsset('#4FA394')).toFile(path.join(images, 'splash-icon-dark.png'));
  await (await centeredAsset('#1C4A43', '#FAF4EC', 5)).toFile(path.join(images, 'icon.png'));
  const nativeAssets = path.join(project, 'ios/scanalyze/Images.xcassets');
  if (fs.existsSync(nativeAssets)) {
    const splashDir = path.join(nativeAssets, 'SplashScreenLogo.imageset');
    for (const [stem, primary] of [['image', '#1C4A43'], ['dark_image', '#4FA394']]) {
      for (const [suffix, pixels] of [['', 200], ['@2x', 400], ['@3x', 600]]) {
        await (await centeredAsset(primary, undefined, 0, pixels)).toFile(path.join(splashDir, `${stem}${suffix}.png`));
      }
    }
    await (await centeredAsset('#1C4A43', '#FAF4EC', 5)).toFile(path.join(nativeAssets, 'AppIcon.appiconset/App-Icon-1024x1024@1x.png'));
  }
  console.log('Generated Scanalyze brand assets from the in-app vector.');
}
module.exports = { alphaBounds, centeredAsset, svg };
if (require.main === module) {
  generate().catch(error => { console.error(error); process.exitCode = 1; });
}
