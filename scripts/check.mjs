import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { checkContractParity, checkImportCycles, checkPortBoundary } from './check-graph.mjs';
import { buildCodemapText, parseContractHeader } from './codemap.mjs';

const ROOT = fs.realpathSync(process.cwd());
const args = process.argv.slice(2);
const errors = [];
const countLines = (file) => fs.readFileSync(file, 'utf8').split(/\r?\n/).length;
const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');
const isCodeFile = (p) => /\.(js|ts|tsx)$/.test(p) && !p.endsWith('.d.ts');

function walkFiles(dir, extFilter) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, extFilter));
    else if (!extFilter || extFilter(full)) out.push(full);
  }
  return out;
}

function checkHygiene(file, allowLocalStorage = false) {
  const text = fs.readFileSync(file, 'utf8');
  if (/^\s*window\.[a-zA-Z0-9_$]+\s*=/m.test(text)) errors.push(`[HYGIENE] window.* assignment forbidden in ${rel(file)}`);
  if (!allowLocalStorage && /\blocalStorage\b/.test(text) && !/\.test\.(js|ts|tsx)$/.test(file)) {
    errors.push(`[HYGIENE] direct localStorage access forbidden in ${rel(file)}`);
  }
}

function checkShell() {
  for (const dir of [path.join(ROOT, 'src', 'app'), path.join(ROOT, 'src', 'shared')]) {
    const maxLines = dir.endsWith(`${path.sep}shared`) ? 150 : 200;
    for (const f of walkFiles(dir, isCodeFile)) {
      const lines = countLines(f);
      if (lines > maxLines) errors.push(`[LINE] ${rel(f)} has ${lines}L (max ${maxLines}L)`);
      checkHygiene(f, /shared[\\/]storage(?:-sync)?\.(js|ts)$/.test(f));
    }
  }
}

function checkI18n() {
  const coreJson = path.join(ROOT, 'src', 'shared', 'i18n-core.json');
  const featureJsons = walkFiles(path.join(ROOT, 'src', 'features'), (p) => p.endsWith('.i18n.json'));
  for (const f of [...(fs.existsSync(coreJson) ? [coreJson] : []), ...featureJsons]) {
    const lines = countLines(f);
    if (lines > 150) errors.push(`[I18N] ${rel(f)} has ${lines}L (max 150L)`);
    const data = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (JSON.stringify(Object.keys(data.id || {}).sort()) !== JSON.stringify(Object.keys(data.en || {}).sort())) {
      errors.push(`[I18N] id/en key mismatch in ${rel(f)}`);
    }
  }
}

function checkCss() {
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  if (/<style[\s>]/i.test(indexHtml)) errors.push('[CSS] inline <style> forbidden in index.html');
  const cssFiles = [
    path.join(ROOT, 'style.css'),
    ...walkFiles(path.join(ROOT, 'src', 'styles'), (p) => p.endsWith('.css')),
    ...walkFiles(path.join(ROOT, 'src', 'features'), (p) => p.endsWith('.css'))
  ].filter((f) => fs.existsSync(f));
  for (const f of cssFiles) {
    const lines = countLines(f);
    if (lines > 200) errors.push(`[CSS] ${rel(f)} has ${lines}L (max 200L)`);
    if (f.includes(`${path.sep}features${path.sep}`)) {
      const text = fs.readFileSync(f, 'utf8');
      if (!/@layer\s+features\b/.test(text)) errors.push(`[CSS] ${rel(f)} must wrap rules in @layer features`);
      if (/#[0-9a-fA-F]{3,8}\b/.test(text)) errors.push(`[CSS] raw hex color forbidden in ${rel(f)}; use tokens.css`);
      if (/\bz-index\s*:\s*-?\d+/.test(text)) errors.push(`[CSS] raw z-index forbidden in ${rel(f)}; use --z-* token`);
    }
  }
}

function checkFeature(name) {
  const dir = path.join(ROOT, 'src', 'features', name);
  if (!fs.existsSync(dir)) return errors.push(`[FEATURE] missing ${rel(dir)}`);
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) errors.push(`[FLAT] nested folder forbidden: ${rel(path.join(dir, entry.name))}`);
  }
  const tsContract = path.join(dir, `${name}.contract.ts`);
  const contractFile = fs.existsSync(tsContract) ? tsContract : path.join(dir, `${name}.contract.js`);
  if (!fs.existsSync(contractFile)) errors.push(`[CONTRACT] missing ${rel(contractFile)}`);
  else {
    const cLines = countLines(contractFile);
    if (cLines > 60) errors.push(`[CONTRACT] ${rel(contractFile)} has ${cLines}L (max 60L)`);
    const meta = parseContractHeader(contractFile);
    if (!meta || meta.name !== name) errors.push(`[CONTRACT] invalid @feature header in ${rel(contractFile)}`);
    checkContractParity(contractFile, errors);
    for (const line of fs.readFileSync(contractFile, 'utf8').split(/\r?\n/)) {
      if (!/^\s*import\b/.test(line) || /^\s*import\s+type\b/.test(line)) continue;
      if (!/^import\s+\{\s*defineFeature\s*\}\s+from\s+['"]@\/app\/define-feature(?:\.js)?['"];?$/.test(line.trim())) {
        errors.push(`[CONTRACT] forbidden runtime import in ${rel(contractFile)}: ${line.trim()}`);
      }
    }
  }
  checkPortBoundary(dir, errors);
  for (const f of walkFiles(dir, (p) => isCodeFile(p) || p.endsWith('.css'))) {
    if (/^index\.(js|ts|tsx)$/.test(path.basename(f))) errors.push(`[BARREL] barrel forbidden: ${rel(f)}`);
    const lines = countLines(f);
    if (lines > 200) errors.push(`[LINE] ${rel(f)} has ${lines}L (max 200L)`);
    if (isCodeFile(f)) {
      checkHygiene(f, false);
      for (const m of fs.readFileSync(f, 'utf8').matchAll(/from\s+['"]([^'"]+)['"]/g)) {
        if (m[1].includes('/features/') && !/\.contract(?:\.(?:js|ts))?$/.test(m[1])) {
          errors.push(`[ISOLATION] cross-feature non-contract import "${m[1]}" in ${rel(f)}`);
        }
      }
    }
  }
}

function checkSize() {
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'size.config.json'), 'utf8'));
  const assetsDir = path.join(ROOT, 'dist', 'assets');
  if (!fs.existsSync(assetsDir)) return errors.push('[SIZE] dist/assets missing; run npm run build');
  for (const name of fs.readdirSync(assetsDir)) {
    if (!name.endsWith('.js') && !name.endsWith('.css')) continue;
    const gz = zlib.gzipSync(fs.readFileSync(path.join(assetsDir, name))).length;
    if (name === 'index.js' && gz > cfg.shellJsMaxGzBytes) errors.push(`[SIZE] assets/index.js ${gz}B gz > ${cfg.shellJsMaxGzBytes}B`);
    else if (name === 'index.css' && gz > cfg.shellCssMaxGzBytes) errors.push(`[SIZE] assets/index.css ${gz}B gz > ${cfg.shellCssMaxGzBytes}B`);
    else if (name !== 'index.js' && name !== 'index.css' && gz > cfg.lazyChunkMaxGzBytes) errors.push(`[SIZE] assets/${name} ${gz}B gz > ${cfg.lazyChunkMaxGzBytes}B`);
  }
}

function checkSelf() {
  for (const req of ['size.config.json', 'CODEMAP.md']) {
    if (!fs.existsSync(path.join(ROOT, req))) errors.push(`[SELF] missing ${req}`);
  }
  const plat = path.join(ROOT, 'PLATFORM.md');
  if (!fs.existsSync(plat)) errors.push('[SELF] missing PLATFORM.md');
  else if (countLines(plat) > 60) errors.push(`[SELF] PLATFORM.md has ${countLines(plat)}L (max 60L)`);
  if (countLines(path.join(ROOT, 'scripts', 'check.mjs')) > 200) errors.push('[SELF] scripts/check.mjs > 200L');
}

function checkFull() {
  checkSelf();
  checkShell();
  checkI18n();
  checkCss();
  const featuresDir = path.join(ROOT, 'src', 'features');
  const features = fs.existsSync(featuresDir) ? fs.readdirSync(featuresDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : [];
  if (features.length === 0) errors.push('[FEATURE] no features found under src/features/');
  features.forEach(checkFeature);
  checkImportCycles(errors);
  const mainEntry = fs.existsSync(path.join(ROOT, 'src', 'main.ts')) ? path.join(ROOT, 'src', 'main.ts') : path.join(ROOT, 'src', 'main.js');
  if (countLines(mainEntry) > 200) errors.push(`[LINE] ${rel(mainEntry)} has ${countLines(mainEntry)}L (max 200L)`);
  checkHygiene(mainEntry, false);
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  if (/\son(?:click|change|input|keydown|submit)=/i.test(indexHtml)) errors.push('[HTML] inline on*= handlers forbidden in index.html');
  for (const legacy of ['core', 'hardware', 'ui', 'modules']) {
    if (fs.existsSync(path.join(ROOT, 'src', legacy))) errors.push(`[LEGACY] src/${legacy} must be removed after migration`);
  }
  const actualMap = fs.existsSync(path.join(ROOT, 'CODEMAP.md')) ? fs.readFileSync(path.join(ROOT, 'CODEMAP.md'), 'utf8') : '';
  if (buildCodemapText() !== actualMap) errors.push('[CODEMAP] CODEMAP.md stale; run npm run codemap');
}

const positionalFeature = args.find((a) => !a.startsWith('-'));
if (args.includes('--self')) checkSelf();
else if (args.includes('--shell')) checkShell();
else if (args.includes('--i18n')) checkI18n();
else if (args.includes('--css')) checkCss();
else if (args.includes('--size')) checkSize();
else if (args.includes('--feature')) {
  const fname = args[args.indexOf('--feature') + 1];
  if (!fname) errors.push('[CLI] --feature requires feature name');
  else { checkFeature(fname); checkImportCycles(errors); }
} else if (positionalFeature) { checkFeature(positionalFeature); checkImportCycles(errors); }
else checkFull();

const scope = positionalFeature && !args.includes('--feature') ? positionalFeature : args.join(' ') || 'full';
if (errors.length > 0) {
  console.error(errors.slice(0, 35).join('\n'));
  console.error(`CHECK FAIL scope=${scope} exit=1`);
  process.exit(1);
}
console.log(`CHECK PASS scope=${scope} exit=0`);
