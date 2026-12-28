const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('exportFilm',{
  save:(name,data)=>ipcRenderer.invoke('frame',name,data),
  done:status=>ipcRenderer.send('finish',status)
});
