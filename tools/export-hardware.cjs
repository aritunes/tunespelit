// From a godot checkout with HopeTest dependencies installed, run
// electron tools/export-hardware.cjs. Nothing is written until the GLB validates.
const fs=require('node:fs'), path=require('node:path'),os=require('node:os'),z=require('node:zlib');
const {app,BrowserWindow,ipcMain}=require('electron');
const root=path.resolve(process.argv.find(a=>a.startsWith('--source='))?.slice(9)||path.join(__dirname,'../HopeTest'));
const {build}=require(root+'/node_modules/esbuild');
const read=f=>fs.readFileSync(f,'utf8');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'hopetest-export-'));
app.commandLine.appendSwitch('mute-audio');
app.setPath('userData',temp);
app.commandLine.appendSwitch('force-high-performance-gpu');
let win,pack;
app.whenReady().then(async()=>{
  const output=await build({entryPoints:[root+'/src/boot.js'],bundle:true,
    loader:{'.webp':'binary','.bin':'binary'},minify:true,format:'iife',target:'es2022',
    write:false,legalComments:'none',plugins:[{name:'native',setup(b){
      b.onLoad({filter:/[\\/]src[\\/]main\.js$/},args=>({
        contents:read(args.path)+'\n'+read(__dirname+'/hardware-export.js'),loader:'js'}));
    }}]});
  const html=read(root+'/src/index.html').replace('/*BUNDLE*/',()=>output.outputFiles[0].text.replaceAll('</script','<\\/script'));
  fs.writeFileSync(path.join(temp,'index.html'),html);
  win=new BrowserWindow({width:1600,height:900,useContentSize:true,show:false,
    webPreferences:{backgroundThrottling:false,preload:path.join(__dirname,'export-preload.cjs'),
      sandbox:true,contextIsolation:true,nodeIntegration:false}});
  win.webContents.on('console-message',(_e,_v,msg)=>{if(/Error|invalid/i.test(msg))console.error(msg.slice(0,400))});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',e=>e.preventDefault());
  win.webContents.on('render-process-gone',()=>app.exit(1));
  ipcMain.handle('frame',(e,name,data)=>{
    if(e.sender!==win.webContents||data.byteLength>100000000)throw Error('Unexpected image');
    if(name==='error.txt')console.error(Buffer.from(data).toString());
    if(name!=='hardware.bin')return;
    const candidate=Buffer.from(data);
    const bytes=z.gunzipSync(candidate,{maxOutputLength:100000000});
    if(bytes.toString('ascii',0,4)!=='glTF'||bytes.readUInt32LE(8)!==bytes.length)throw Error('Bad GLB');
    const json=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
    if(!['Cabinet','Hatch','Head','Rotor','Scanner','Readout','Module','Cable','Drop','Neck','Elbow','FoliageBreach','Truss','Shard9'].every(n=>json.nodes.some(o=>o.name===n))||json.meshes.length<40)throw Error('Missing hardware');
    pack=candidate;
  });
  ipcMain.on('finish',(e,status)=>{
    if(e.sender!==win.webContents||status||!pack)return app.exit(1);
    fs.writeFileSync(path.resolve(__dirname,'../native/hardware.bin'),pack);
    console.log('Hardware exported',pack.length);
    app.exit(0);
  });
  setTimeout(()=>app.exit(1),180000);
  await win.loadFile(path.join(temp,'index.html'),{query:{q:'max',hold:'1'}});
}).catch(e=>{console.error(e);app.exit(1)});
