

// Keep the existing workspace and appearance when upgrading the renamed app.
import { app, BrowserWindow, Menu, session, net } from 'electron';
import path from 'node:path';
import * as linksModule from './links.ts';
import * as backupsModule from './backups.ts';
import * as paddockIpcModule from './paddock-ipc.ts';
import * as saveDialogModule from './save-dialog.ts';
import * as storageIpcModule from './storage-ipc.ts';
import * as updateIpcModule from './update-ipc.ts';
import packageJson from '../package.json' with { type: 'json' };
app.setPath('userData', path.join(app.getPath('appData'), 'SlotForge Calculator'));
app.setName('SlotForge Telemetry');
function createWindow() {
  const win = new BrowserWindow({
    width: 1440, height: 980, minWidth: 760, minHeight: 620,
    title: 'SlotForge Telemetry', backgroundColor: '#171b21', icon: path.join(import.meta.dirname, process.platform === 'win32' ? '../assets/icon.ico' : '../assets/icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(import.meta.dirname,'preload.cjs') }
  });
  linksModule.guardLinks(win.webContents);
  win.loadFile(path.join(import.meta.dirname, '../renderer/index.html'));
}
// A second process must not silently overwrite the first process's draft.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
app.on('second-instance', () => {
  const win=BrowserWindow.getAllWindows()[0];
  if(win){if(win.isMinimized())win.restore();win.show();win.focus();}
});
app.whenReady().then(() => {
  // The window starts loading first; checking stored races and laps then overlaps with it. Both happen in this
  // same synchronous step, so every handler exists before the page can send its first request.
  // A restore or save that was cut off last time is finished or cleared before any store reads its file.
  backupsModule.recover(app.getPath('userData'));
  createWindow();
  const paddock=paddockIpcModule.registerPaddock(app.getPath('userData'));
  storageIpcModule.registerStorage(app.getPath('userData'),{version:app.getVersion()});
  // "A new version is available": installed/portable apps ask GitHub once at start; development copies,
  // automated runs and SLOTFORGE_NO_UPDATE_CHECK only check when Check now is clicked.
  const updates=updateIpcModule.registerUpdates(app.getPath('userData'),{current:app.getVersion(),homepage:packageJson.homepage,
    fetch:(url,init)=>net.fetch(url,init),downloads:app.getPath('downloads'),
    edition:{platform:process.platform,arch:process.arch,portable:!!process.env.PORTABLE_EXECUTABLE_FILE,appImage:!!process.env.APPIMAGE},
    automatic:app.isPackaged&&!process.env.SLOTFORGE_NO_UPDATE_CHECK});
  app.on('before-quit',()=>{paddock.disconnect();updates.dispose();});
  saveDialogModule.saveDownloads(session.defaultSession,app.getPath('userData'));
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  const menu: Electron.MenuItemConstructorOptions[]=[
    ...(process.platform === 'darwin' ? [({role:'appMenu'} as Electron.MenuItemConstructorOptions)] : []),
    { label: 'File', submenu: [{ role: 'quit' }] },
    { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'togglefullscreen' }] }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(menu));
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
