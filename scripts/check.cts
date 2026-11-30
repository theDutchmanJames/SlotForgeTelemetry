const { readdirSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
// The JavaScript that is left (the update check and update window shared with Circuit and Timing).
for (const dir of ['src', 'renderer']) {
  for (const file of readdirSync(dir).filter(name => /\.(cjs|js)$/.test(name) && !name.endsWith('.bundle.js'))) {
    execFileSync(process.execPath, ['--check', `${dir}/${file}`], { stdio: 'inherit' });
  }
}
console.log('JavaScript syntax checks passed.');
// Type checks: the main process and the models (tsconfig.json), then the page scripts (tsconfig.pages.json).
for (const project of ['tsconfig.json', 'tsconfig.pages.json']) execFileSync(process.execPath, [path.join(path.dirname(require.resolve('typescript/package.json')), 'bin', 'tsc'), '-p', project], { stdio: 'inherit' });
console.log('Type checks passed.');
