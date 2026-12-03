import fs from 'node:fs';
import path from 'node:path';
import { parseContractHeader } from './codemap.mjs';

const ROOT = fs.realpathSync(process.cwd());
const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');

function walkTs(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkTs(full));
    else if (/\.(ts|tsx)$/.test(full) && !full.endsWith('.d.ts') && !/\.test\.(ts|tsx)$/.test(full)) out.push(full);
  }
  return out;
}

function resolveImportTarget(fromFile, spec) {
  let base = null;
  if (spec.startsWith('@/')) base = path.join(ROOT, 'src', spec.slice(2));
  else if (spec.startsWith('.')) base = path.resolve(path.dirname(fromFile), spec);
  else return null;
  const stem = base.replace(/\.(js|ts|tsx)$/, '');
  for (const cand of [base, `${stem}.ts`, `${stem}.tsx`]) {
    if (fs.existsSync(cand) && fs.statSync(cand).isFile()) return cand;
  }
  return null;
}

function extractManifestArrays(text) {
  const blockMatch = text.match(/defineFeature\(\s*\{([\s\S]*?)\}\s*\)/);
  const block = blockMatch ? blockMatch[1] : text;
  const idMatch = block.match(/\bid:\s*['"]([^'"]+)['"]/);
  const domMatch = block.match(/\bdomain:\s*['"]([^'"]+)['"]/);
  const slotsMatch = block.match(/\bslots:\s*\[([^\]]*)\]/);
  const slots = slotsMatch ? [...slotsMatch[1].matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]) : [];
  let cmds = [];
  const cmdsArrayMatch = block.match(/\bcmds:\s*\[([\s\S]*?)\]/);
  if (cmdsArrayMatch) {
    cmds = [...cmdsArrayMatch[1].matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
  } else {
    const varMatch = block.match(/\bcmds:\s*([A-Za-z0-9_$]+)/);
    if (varMatch) {
      const defRe = new RegExp(`const\\s+${varMatch[1]}\\s*=\\s*['"]([^'"]+)['"]\\s*\\.split\\(`);
      const defMatch = text.match(defRe);
      if (defMatch) cmds = defMatch[1].trim().split(/\s+/).filter(Boolean);
    }
  }
  return { id: idMatch?.[1] ?? '', domain: domMatch?.[1] ?? '', slots, cmds };
}

export function checkContractParity(contractFile, errors) {
  const meta = parseContractHeader(contractFile);
  if (!meta) return;
  const body = fs.readFileSync(contractFile, 'utf8');
  const manifest = extractManifestArrays(body);
  if (manifest.id !== meta.name) errors.push(`[PARITY] id "${manifest.id}" != @feature "${meta.name}" in ${rel(contractFile)}`);
  if (manifest.domain !== meta.domain) errors.push(`[PARITY] domain "${manifest.domain}" != "${meta.domain}" in ${rel(contractFile)}`);
  const hdrSlots = meta.slots === 'none' ? [] : meta.slots.split(',').map((s) => s.trim()).filter(Boolean);
  if (JSON.stringify(hdrSlots) !== JSON.stringify(manifest.slots)) {
    errors.push(`[PARITY] header/manifest slots mismatch in ${rel(contractFile)}`);
  }
  const hdrCmds = meta.cmds === 'none' ? [] : meta.cmds.split(',').map((s) => s.trim()).filter(Boolean);
  if (JSON.stringify(hdrCmds) !== JSON.stringify(manifest.cmds)) {
    errors.push(`[PARITY] header/manifest cmds mismatch in ${rel(contractFile)}`);
  }
}

export function checkPortBoundary(featureDir, errors) {
  for (const file of walkTs(featureDir)) {
    const text = fs.readFileSync(file, 'utf8');
    for (const line of text.split(/\r?\n/)) {
      if (/^\s*import\s+type\b/.test(line)) continue;
      if (/shared\/(storage|media|system|toast)\b/.test(line)) {
        errors.push(`[PORT] direct shared import forbidden in ${rel(file)}; use @/app/ports`);
      }
    }
  }
}

export function checkImportCycles(errors) {
  const files = walkTs(path.join(ROOT, 'src'));
  const graph = new Map();
  for (const file of files) {
    const deps = [];
    const text = fs.readFileSync(file, 'utf8');
    for (const m of text.matchAll(/^(?!\s*(?:import|export)\s+type\b).*?\bfrom\s+['"]([^'"]+)['"]/gm)) {
      const target = resolveImportTarget(file, m[1]);
      if (target) deps.push(target);
    }
    graph.set(file, deps);
  }
  const state = new Map();
  const stack = [];
  const dfs = (node) => {
    const st = state.get(node) ?? 0;
    if (st === 1) {
      const idx = stack.indexOf(node);
      const cycle = [...stack.slice(idx), node].map(rel).join(' -> ');
      errors.push(`[CYCLE] circular import: ${cycle}`);
      return;
    }
    if (st === 2) return;
    state.set(node, 1);
    stack.push(node);
    for (const dep of graph.get(node) ?? []) dfs(dep);
    stack.pop();
    state.set(node, 2);
  };
  for (const file of files) dfs(file);
}
