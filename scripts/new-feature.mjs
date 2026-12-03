import fs from 'node:fs';
import path from 'node:path';
import { buildCodemapText } from './codemap.mjs';

const ROOT = fs.realpathSync(process.cwd());
const [rawName, rawDomain] = process.argv.slice(2);

if (!rawName || !/^[a-z][a-z0-9-]+$/.test(rawName)) {
  console.error('Usage: npm run new:feature -- <kebab-name> [domain]');
  process.exit(1);
}

const domain = rawDomain && /^[a-z][a-z0-9-]+$/.test(rawDomain) ? rawDomain : rawName.split('-')[0];
const dir = path.join(ROOT, 'src', 'features', rawName);
if (fs.existsSync(dir)) {
  console.error(`Feature already exists: src/features/${rawName}`);
  process.exit(1);
}

fs.mkdirSync(dir, { recursive: true });
const cmdId = `${domain}:${rawName}-init`;

fs.writeFileSync(
  path.join(dir, `${rawName}.contract.ts`),
  `// @feature ${rawName} | domain: ${domain} | slots: none | cmds: ${cmdId} | summary: ${rawName} feature slice

import { defineFeature } from '@/app/define-feature.js';

declare module '@/app/command-bus' {
  interface CommandRegistry {
    '${cmdId}': undefined;
  }
}

export const featureManifest = defineFeature({
  id: '${rawName}',
  domain: '${domain}',
  slots: [],
  cmds: ['${cmdId}'],
  enabled: true,
  load: () => import('./${rawName}.feature.js')
});
`,
  'utf8'
);

fs.writeFileSync(
  path.join(dir, `${rawName}.feature.ts`),
  `import { registerCommand } from '../../app/command-bus.js';

export function initFeature(): void {
  registerCommand('${cmdId}', () => {});
}
`,
  'utf8'
);

fs.writeFileSync(
  path.join(dir, `${rawName}.test.ts`),
  `import { describe, expect, it } from 'vitest';
import { hasCommand } from '../../app/command-bus.js';
import { featureManifest } from './${rawName}.contract.js';
import { initFeature } from './${rawName}.feature.js';

describe('${rawName} feature', () => {
  it('registers manifest commands on initFeature', () => {
    expect(featureManifest.id).toBe('${rawName}');
    initFeature();
    expect(hasCommand('${cmdId}')).toBe(true);
  });
});
`,
  'utf8'
);

fs.writeFileSync(path.join(ROOT, 'CODEMAP.md'), buildCodemapText(), 'utf8');
console.log(`Scaffolded src/features/${rawName}/ and updated CODEMAP.md.`);
