// Builds what Electron runs (npm run build; --watch rebuilds on every change).
// build/main.cjs and build/preload.cjs: the main process and the preload, each one file. renderer/app.bundle.js:
// the whole page (renderer/main.ts and everything it imports). build/ sits next to renderer/, so
// build/../renderer/index.html is the same page the main process has always loaded and checked IPC senders against.
// The preload must stay one self-contained file: a sandboxed preload can only require 'electron'.
// Type checking is separate (npm run typecheck); esbuild only removes the types.
const esbuild: typeof import('esbuild') = require('esbuild');
const path: typeof import('node:path') = require('node:path');
const fs: typeof import('node:fs') = require('node:fs');
const root = path.join(__dirname, '..');
const watch = process.argv.includes('--watch');

// A .cts file is CommonJS (src/update-check.cts, the same file as in Circuit). Bundled as it is, esbuild would
// take its type-only `export type` lines for ES module syntax; so the types come off first, which leaves plain
// CommonJS (module.exports), the same code Node runs.
const commonJsTypeScript: import('esbuild').Plugin = {
  name: 'cts-as-commonjs',
  setup(build) {
    build.onLoad({ filter: /\.cts$/ }, args => ({ contents: esbuild.transformSync(fs.readFileSync(args.path, 'utf8'), { loader: 'ts' }).code, loader: 'js' }));
  },
};

const node: import('esbuild').BuildOptions = {
  plugins: [commonJsTypeScript],
  absWorkingDir: root,
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  external: ['electron'],
  // The modules find the page with import.meta.dirname (src/ when Node runs them, build/ in the bundle).
  define: { 'import.meta.dirname': '__dirname' },
  logLevel: 'warning',
  legalComments: 'none',
};
const page: import('esbuild').BuildOptions = {
  absWorkingDir: root,
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: 'chrome120',
  logLevel: 'warning',
  legalComments: 'none',
};
const targets = [
  { ...node, entryPoints: ['src/main.ts'], outfile: 'build/main.cjs' },
  { ...node, entryPoints: ['src/preload.ts'], outfile: 'build/preload.cjs' },
  // The page: the only script renderer/index.html loads.
  { ...page, entryPoints: ['renderer/main.ts'], outfile: 'renderer/app.bundle.js' },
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
