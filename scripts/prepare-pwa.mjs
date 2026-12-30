import fs from 'node:fs';
import path from 'node:path';

const targetDir = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve('dist');
const publicDir = path.resolve('public');

if (!fs.existsSync(targetDir)) {
  console.error(`Output directory not found: ${targetDir}`);
  process.exit(1);
}

// 1. Copy public/ (manifest.json, sw.js, icons/)
fs.cpSync(publicDir, targetDir, { recursive: true, force: true });

// 2. Patch index.html for Japanese PWA + relative paths (GitHub Pages subpath safe)
const indexPath = path.join(targetDir, 'index.html');
if (!fs.existsSync(indexPath)) {
  console.error(`index.html not found in ${targetDir}`);
  process.exit(1);
}

let html = fs.readFileSync(indexPath, 'utf8');

html = html.replace('<html lang="en">', '<html lang="ja">');
html = html.replaceAll('src="/_expo/', 'src="./_expo/');
html = html.replaceAll('href="/favicon.ico"', 'href="./favicon.ico"');
html = html.replaceAll('href="/assets/', 'href="./assets/');
html = html.replaceAll('src="/assets/', 'src="./assets/');

const themeColorLine = html.includes('name="theme-color"')
  ? ''
  : '\n    <meta name="theme-color" content="#1E3A5F" />';

const pwaHeadTags = `
    <link rel="manifest" href="./manifest.json" />${themeColorLine}
    <meta name="description" content="徳島県板野郡藍住町南地区のごみ収集カレンダー・分別検索・通知登録アプリ" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <meta name="apple-mobile-web-app-title" content="藍住ごみ通知" />
    <link rel="apple-touch-icon" href="./icons/apple-touch-icon.png" />`;

if (!html.includes('rel="manifest"')) {
  html = html.replace('</head>', `${pwaHeadTags}\n  </head>`);
}

const swRegisterScript = `
    <script>
      if ('serviceWorker' in navigator) {
        window.addEventListener('load', function () {
          navigator.serviceWorker.register('./sw.js').catch(function () {});
        });
      }
    </script>`;

if (!html.includes('serviceWorker.register')) {
  html = html.replace('</body>', `${swRegisterScript}\n  </body>`);
}

fs.writeFileSync(indexPath, html, 'utf8');

// 3. Patch root-relative asset URLs inside JS bundles so icon fonts work on GitHub Pages subpaths
const jsDir = path.join(targetDir, '_expo', 'static', 'js', 'web');
if (fs.existsSync(jsDir)) {
  for (const file of fs.readdirSync(jsDir)) {
    if (!file.endsWith('.js')) continue;
    const filePath = path.join(jsDir, file);
    const original = fs.readFileSync(filePath, 'utf8');
    const patched = original
      .replaceAll('"/assets/', '"./assets/')
      .replaceAll("'/assets/", "'./assets/")
      .replaceAll('"/_expo/', '"./_expo/')
      .replaceAll("'/_expo/", "'./_expo/");
    if (patched !== original) {
      fs.writeFileSync(filePath, patched, 'utf8');
      console.log(`Patched asset URLs in ${file}`);
    }
  }
}

// 4. Create .nojekyll so GitHub Pages serves _expo/ directory without Jekyll ignoring it
fs.writeFileSync(path.join(targetDir, '.nojekyll'), '', 'utf8');

console.log(`PWA assets & index.html patched successfully in ${targetDir}`);
