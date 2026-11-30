const { readdirSync }: typeof import('node:fs') = require('node:fs');
const { execFileSync }: typeof import('node:child_process') = require('node:child_process');
const path: typeof import('node:path') = require('node:path');
// The JavaScript that is left (the update check and update window shared with Circuit and Timing).
for (const dir of ['src', 'renderer']) {
  for (const file of readdirSync(dir).filter(name => /\.(cjs|js)$/.test(name) && !name.endsWith('.bundle.js'))) {
    execFileSync(process.execPath, ['--check', `${dir}/${file}`], { stdio: 'inherit' });
  }
}
console.log('JavaScript syntax checks passed.');
// Type checks: the main process and the models (tsconfig.json), the page (tsconfig.pages.json), then the tests
// and scripts (tsconfig.tools.json).
for (const project of ['tsconfig.json', 'tsconfig.pages.json', 'tsconfig.tools.json']) execFileSync(process.execPath, [path.join(path.dirname(require.resolve('typescript/package.json')), 'bin', 'tsc'), '-p', project], { stdio: 'inherit' });
console.log('Type checks passed.');
