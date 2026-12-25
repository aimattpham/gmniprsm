const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('gmniEmbeddedApps', {
  isDesktop: true,
  show: (appKey, bounds) => ipcRenderer.invoke('embedded:show', { appKey, bounds }),
  hide: () => ipcRenderer.invoke('embedded:hide'),
  setBounds: (appKey, bounds) => ipcRenderer.invoke('embedded:set-bounds', { appKey, bounds }),
  navigate: (appKey, action) => ipcRenderer.invoke('embedded:navigate', { appKey, action }),
  zoom: (appKey, mode) => ipcRenderer.invoke('embedded:zoom', { appKey, mode }),
  openExternal: (appKey, url) => ipcRenderer.invoke('embedded:open-external', { appKey, url }),
  clearSession: () => ipcRenderer.invoke('embedded:clear-session'),
  getState: (appKey) => ipcRenderer.invoke('embedded:get-state', { appKey }),
  onStateChange: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('embedded:state', handler);
    return () => ipcRenderer.removeListener('embedded:state', handler);
  },
});
