const { execFileSync }: typeof import('node:child_process') = require('node:child_process');
const path: typeof import('node:path') = require('node:path');
// Everything in src/, renderer/, tests/ and scripts/ is TypeScript, so tsc checks the syntax too.
// Type checks: the main process and the models (tsconfig.json), the page (tsconfig.pages.json), then the tests
// and scripts (tsconfig.tools.json).
for (const project of ['tsconfig.json', 'tsconfig.pages.json', 'tsconfig.tools.json']) execFileSync(process.execPath, [path.join(path.dirname(require.resolve('typescript/package.json')), 'bin', 'tsc'), '-p', project], { stdio: 'inherit' });
console.log('Type checks passed.');
// The shared library engine must be exactly the artifact Timing and Paddock ship (scripts/vendor-library.cts).
const problems=(require('./vendor-library.cts') as import('./vendor-library.cts').Exports).verify();
if(problems.length){console.error('vendor/slotforge-library does not match its manifest:\n '+problems.join('\n '));process.exit(1);}
console.log('Shared library '+(require('./vendor-library.cts') as import('./vendor-library.cts').Exports).libraryVersion()+' matches its manifest.');
