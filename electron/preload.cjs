const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  getSources: () => ipcRenderer.invoke('get-sources'),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  setBadge: (count) => ipcRenderer.invoke('set-badge', Number(count) || 0)
});
