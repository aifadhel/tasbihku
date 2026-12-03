import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const realRoot = fs.realpathSync(process.cwd());
const knipBin = path.join(realRoot, 'node_modules', 'knip', 'bin', 'knip.js');
const result = spawnSync(process.execPath, [knipBin, ...process.argv.slice(2)], {
  cwd: realRoot,
  stdio: 'inherit'
});
process.exit(result.status ?? 1);
