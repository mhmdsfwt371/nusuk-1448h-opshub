const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('nusukDesktop', {
  isElectron: true,
  syncPortalApi: (creds) => ipcRenderer.invoke('portal:sync', creds),
  savePortalCreds: (creds) => ipcRenderer.invoke('portal:saveCreds', creds),
  loadPortalCreds: () => ipcRenderer.invoke('portal:loadCreds'),
  readOneDriveTasks: (filePath) => ipcRenderer.invoke('onedrive:readTasks', filePath),
  getGitHubCliToken: () => ipcRenderer.invoke('github:getCliToken'),
});
