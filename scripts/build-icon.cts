// Export desktop icons from the canonical Gear & dial SVG also used by the UI: the 1024 px PNG (macOS), the Windows ICO,
// and assets/icons/<size>x<size>.png for Linux. Linux desktops look up app icons in the standard hicolor sizes, up to
// 512 px, so a lone 1024 px icon showed as a blank one there (found in SlotForge Circuit). Run: npm run icons
const {app,BrowserWindow}: typeof import('electron')=require('electron');
const fs: typeof import('node:fs')=require('node:fs'),path: typeof import('node:path')=require('node:path');
const root=path.resolve(__dirname,'..'),assets=path.join(root,'assets');
fs.mkdirSync(path.join(root,'test-results'),{recursive:true});
const tidy: import('../tests/tidy.cts').Exports=require('../tests/tidy.cts');
app.setPath('userData',tidy(fs.mkdtempSync(path.join(root,'test-results','icon-profile-'))));
app.disableHardwareAcceleration();
const svg=fs.readFileSync(path.join(assets,'icon.svg'),'utf8');
app.whenReady().then(async()=>{
  const win=new BrowserWindow({show:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}});
  try{
    await win.loadURL('data:text/html,<html><body></body></html>');
    const sizes=[16,24,32,48,64,128,256],linux=[16,24,32,48,64,96,128,256,512],images=[];
    fs.mkdirSync(path.join(assets,'icons'),{recursive:true});
    for(const size of [...new Set([...sizes,...linux,1024])]){
      const png=await win.webContents.executeJavaScript(`new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=${size};canvas.getContext('2d').drawImage(img,0,0,${size},${size});resolve(canvas.toDataURL('image/png').split(',')[1]);};img.onerror=()=>reject(Error('Icon render failed'));img.src=${JSON.stringify('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))};})`);
      const bytes=Buffer.from(png,'base64');
      if(size===1024)fs.writeFileSync(path.join(assets,'icon.png'),bytes);
      if(sizes.includes(size))images.push(bytes);
      if(linux.includes(size))fs.writeFileSync(path.join(assets,'icons',size+'x'+size+'.png'),bytes);
    }
    const header=Buffer.alloc(6+16*sizes.length);header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4);
    let offset=header.length;
    images.forEach((bytes,i)=>{const entry=6+i*16;header[entry]=header[entry+1]=sizes[i]===256?0:sizes[i];header.writeUInt16LE(1,entry+4);header.writeUInt16LE(32,entry+6);header.writeUInt32LE(bytes.length,entry+8);header.writeUInt32LE(offset,entry+12);offset+=bytes.length;});
    fs.writeFileSync(path.join(assets,'icon.ico'),Buffer.concat([header,...images]));
    console.log('Exported the 1024 px PNG, the Windows ICO (16–256 px) and the Linux icons (16–512 px) from assets/icon.svg.');app.exit(0);
  }catch(error){console.error(error);app.exit(1);}
});
