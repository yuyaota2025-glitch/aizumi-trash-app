import fs from 'node:fs';
import path from 'node:path';

const targetDir = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve('dist');
const publicDir = path.resolve('public');
const rawBasePath = (process.env.PAGES_BASE_PATH || '').trim().replace(/\/+$/, '');
const assetPrefix = rawBasePath ? `${rawBasePath}/` : './';

if (!fs.existsSync(targetDir)) {
  console.error(`Output directory not found: ${targetDir}`);
  process.exit(1);
}

// 1. Copy public/ (manifest.json, sw.js, icons/)
fs.cpSync(publicDir, targetDir, { recursive: true, force: true });

// 2. Patch root-relative asset URLs inside JS bundles so icon fonts work on GitHub Pages subpaths
const jsDir = path.join(targetDir, '_expo', 'static', 'js', 'web');
if (fs.existsSync(jsDir)) {
  for (const file of fs.readdirSync(jsDir)) {
    if (!file.endsWith('.js')) continue;
    const filePath = path.join(jsDir, file);
    const original = fs.readFileSync(filePath, 'utf8');
    const patched = original
      .replaceAll('"/assets/', `"${assetPrefix}assets/`)
      .replaceAll("'/assets/", `'${assetPrefix}assets/`)
      .replaceAll('"./assets/', `"${assetPrefix}assets/`)
      .replaceAll("'./assets/", `'${assetPrefix}assets/`)
      .replaceAll('"/_expo/', `"${assetPrefix}_expo/`)
      .replaceAll("'/_expo/", `'${assetPrefix}_expo/`);
    if (patched !== original) {
      fs.writeFileSync(filePath, patched, 'utf8');
      console.log(`Patched asset URLs in ${file} (prefix: ${assetPrefix})`);
    }
  }
}

// 3. Locate exported Ionicons TTF for reliable @font-face declaration in index.html
let ioniconsRelUrl = '';
const fontsDir = path.join(
  targetDir,
  'assets',
  'node_modules',
  '@expo',
  'vector-icons',
  'build',
  'vendor',
  'react-native-vector-icons',
  'Fonts'
);
if (fs.existsSync(fontsDir)) {
  const ioniconsFile = fs.readdirSync(fontsDir).find((f) => /^Ionicons\..+\.ttf$/i.test(f));
  if (ioniconsFile) {
    ioniconsRelUrl = `${assetPrefix}assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/${ioniconsFile}`;
  }
}

// 4. Patch index.html for Japanese PWA + explicit base path + Ionicons @font-face
const indexPath = path.join(targetDir, 'index.html');
if (!fs.existsSync(indexPath)) {
  console.error(`index.html not found in ${targetDir}`);
  process.exit(1);
}

let html = fs.readFileSync(indexPath, 'utf8');

html = html.replace('<html lang="en">', '<html lang="ja">');
html = html.replaceAll('src="/_expo/', `src="${assetPrefix}_expo/`);
html = html.replaceAll('src="./_expo/', `src="${assetPrefix}_expo/`);
html = html.replaceAll('href="/favicon.ico"', `href="${assetPrefix}favicon.ico"`);
html = html.replaceAll('href="/assets/', `href="${assetPrefix}assets/`);
html = html.replaceAll('src="/assets/', `src="${assetPrefix}assets/`);

const themeColorLine = html.includes('name="theme-color"')
  ? ''
  : '\n    <meta name="theme-color" content="#1E3A5F" />';

const ioniconsTags = ioniconsRelUrl
  ? `
    <link rel="preload" as="font" type="font/ttf" crossorigin href="${ioniconsRelUrl}" />
    <style id="aizumi-ionicons-font">
      @font-face {
        font-family: "ionicons";
        src: url("${ioniconsRelUrl}") format("truetype");
        font-weight: normal;
        font-style: normal;
        font-display: block;
      }
    </style>`
  : '';

const pwaHeadTags = `
    <link rel="manifest" href="${assetPrefix}manifest.json" />${themeColorLine}
    <meta name="description" content="徳島県板野郡藍住町南地区のごみ収集カレンダー・分別検索・通知登録アプリ" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <meta name="apple-mobile-web-app-title" content="藍住ごみ通知" />
    <link rel="apple-touch-icon" href="${assetPrefix}icons/apple-touch-icon.png" />${ioniconsTags}`;

if (!html.includes('rel="manifest"')) {
  html = html.replace('</head>', `${pwaHeadTags}\n  </head>`);
} else if (ioniconsTags && !html.includes('id="aizumi-ionicons-font"')) {
  html = html.replace('</head>', `${ioniconsTags}\n  </head>`);
}

const swRegisterScript = `
    <script>
      if ('serviceWorker' in navigator) {
        window.addEventListener('load', function () {
          navigator.serviceWorker.register('${assetPrefix}sw.js').catch(function () {});
        });
      }
    </script>`;

if (!html.includes('serviceWorker.register')) {
  html = html.replace('</body>', `${swRegisterScript}\n  </body>`);
}

fs.writeFileSync(indexPath, html, 'utf8');

// 5. Create .nojekyll so GitHub Pages serves _expo/ directory without Jekyll ignoring it
fs.writeFileSync(path.join(targetDir, '.nojekyll'), '', 'utf8');

console.log(`PWA assets & index.html patched successfully in ${targetDir} (prefix: ${assetPrefix})`);
