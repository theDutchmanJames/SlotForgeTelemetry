// Builds what Electron runs (npm run build; --watch rebuilds on every change).
// build/main.cjs and build/preload.cjs: the main process and the preload, each one file. renderer/models.bundle.js:
// the calculation models for the page. They sit in build/, next to
// renderer/, so build/../renderer/index.html is the same page the main process has always loaded and checked IPC
// senders against. The preload must stay one self-contained file: a sandboxed preload can only require 'electron'.
// Type checking is separate (npm run typecheck); esbuild only removes the types.
const esbuild = require('esbuild');
const path = require('node:path');
const root = path.join(__dirname, '..');
const watch = process.argv.includes('--watch');

const node = {
  absWorkingDir: root,
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  external: ['electron'],
  logLevel: 'warning',
  legalComments: 'none',
};
const page = {
  absWorkingDir: root,
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: 'chrome120',
  logLevel: 'warning',
  legalComments: 'none',
};
const targets = [
  { ...node, entryPoints: ['src/main.cjs'], outfile: 'build/main.cjs' },
  { ...node, entryPoints: ['src/preload.cjs'], outfile: 'build/preload.cjs' },
  // The page: renderer/index.html loads this before its other scripts.
  { ...page, entryPoints: ['renderer/models.ts'], outfile: 'renderer/models.bundle.js' },
];

async function main() {
  const started = Date.now();
  if (watch) {
    for (const options of targets) await (await esbuild.context(options)).watch();
    console.log('Watching for changes…');
    return;
  }
  const results = await Promise.all(targets.map(options => esbuild.build(options)));
  const warnings = results.reduce((n, r) => n + r.warnings.length, 0);
  if (warnings) throw Error(`The build gave ${warnings} warning(s).`);
  console.log(`Built ${targets.length} files in ${Date.now() - started} ms.`);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
