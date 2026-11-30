import { shell } from 'electron';
// Links that open a new window (the sources under Driver Feedback advice) go to the default browser; the app itself
// never opens another window and never leaves its own page. Only https links: no files, no other schemes.

function guardLinks(webContents: Electron.WebContents){
 webContents.setWindowOpenHandler(({url}: Electron.HandlerDetails)=>{if(/^https:\/\/[^\s]+$/i.test(url))shell.openExternal(url).catch(()=>{});return {action:'deny'};});
 webContents.on('will-navigate',(event: Electron.Event)=>event.preventDefault());
}
export { guardLinks };
