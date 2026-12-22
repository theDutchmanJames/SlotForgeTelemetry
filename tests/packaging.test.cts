const test: typeof import('node:test')=require('node:test'),assert: typeof import('node:assert/strict')=require('node:assert/strict'),fs: typeof import('node:fs')=require('node:fs'),path: typeof import('node:path')=require('node:path');
const root=path.resolve(__dirname,'..'),pkg: typeof import('../package.json')=require('../package.json'),build=pkg.build;
const targets=(value: string|{target:string}|(string|{target:string})[])=>(Array.isArray(value)?value:[value]).map(t=>typeof t==='string'?t:t.target);
test('every desktop platform builds a portable app and an installer',()=>{
  // Windows: portable .exe + NSIS Setup.exe; macOS: ZIP + DMG; Linux: AppImage + DEB.
  assert.deepEqual(targets(build.win.target).sort(),['nsis','portable']);
  assert.deepEqual(targets(build.mac.target).sort(),['dmg','zip']);
  assert.deepEqual(targets(build.linux.target).sort(),['AppImage','deb']);
  assert.equal(pkg.scripts.dist,'electron-builder --win','dist must use the configured Windows targets, not override them');
});
test('release file names are the ones the update check looks for (shared by every SlotForge app)',()=>{
  // See src/update-check.cts fileFor(): <Prefix>-X.Y.Z-Setup-x64.exe, -Portable-x64.exe, -mac-universal.dmg, -linux-….
  assert.equal(build.nsis.artifactName,'SlotForgeTelemetry-${version}-Setup-${arch}.${ext}');
  assert.equal(build.portable.artifactName,'SlotForgeTelemetry-${version}-Portable-${arch}.${ext}');
  assert.equal(build.mac.artifactName,'SlotForgeTelemetry-${version}-mac-${arch}.${ext}');
  assert.equal(build.linux.artifactName,'SlotForgeTelemetry-${version}-linux-${arch}.${ext}');
});
test('Windows installer lets people choose, and uninstalling keeps saved data',()=>{
  assert.equal(build.nsis.oneClick,false);
  assert.equal(build.nsis.allowToChangeInstallationDirectory,true);
  assert.equal(build.nsis.perMachine,false);
  assert.equal(build.nsis.deleteAppDataOnUninstall,false);
});
test('local Windows builder checks for both outputs and uses CRLF',()=>{
  const text=fs.readFileSync(path.join(root,'build-windows.cmd'),'utf8');
  assert.ok(!/[^\r]\n/.test(text),'build-windows.cmd must use CRLF line endings');
  assert.match(text,/-Portable-x64\.exe/);assert.match(text,/-Setup-x64\.exe/);assert.match(text,/--publish never/);
});
test('Linux gets every standard icon size: desktops look up 16–512 px, and a lone 1024 px icon shows blank',()=>{
  assert.equal(build.linux.icon,'assets/icons');
  for(const size of [16,24,32,48,64,96,128,256,512]){
    const png=fs.readFileSync(path.join(root,'assets/icons',size+'x'+size+'.png'));
    assert.equal(png.toString('latin1',1,4),'PNG',size+' px is a PNG');assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[size,size],size+' px has its size');
  }
  assert.equal(build.mac.icon,'assets/icon.png','macOS keeps the 1024 px icon');assert.equal(build.win.icon,'assets/icon.ico');
});
