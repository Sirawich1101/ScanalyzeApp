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
async function generate() {
  const images = path.join(project, 'assets/images');
  await sharp(svg('#1C4A43')).png().toFile(path.join(images, 'splash-icon.png'));
  await sharp(svg('#4FA394')).png().toFile(path.join(images, 'splash-icon-dark.png'));
  await sharp(svg('#1C4A43', '#FAF4EC', 5)).png().toFile(path.join(images, 'icon.png'));
  const nativeAssets = path.join(project, 'ios/scanalyze/Images.xcassets');
  if (fs.existsSync(nativeAssets)) {
    const splashDir = path.join(nativeAssets, 'SplashScreenLogo.imageset');
    for (const [stem, primary] of [['image', '#1C4A43'], ['dark_image', '#4FA394']]) {
      for (const [suffix, pixels] of [['', 200], ['@2x', 400], ['@3x', 600]]) {
        await sharp(svg(primary)).resize(pixels, pixels).png().toFile(path.join(splashDir, `${stem}${suffix}.png`));
      }
    }
    await sharp(svg('#1C4A43', '#FAF4EC', 5)).png().toFile(path.join(nativeAssets, 'AppIcon.appiconset/App-Icon-1024x1024@1x.png'));
  }
  console.log('Generated Scanalyze brand assets from the in-app vector.');
}
generate().catch(error => { console.error(error); process.exitCode = 1; });
