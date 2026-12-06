const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('nusukDesktop', {
  isElectron: true,
  syncPortalApi: (creds) => ipcRenderer.invoke('portal:sync', creds),
  readOneDriveTasks: (filePath) => ipcRenderer.invoke('onedrive:readTasks', filePath),
});
