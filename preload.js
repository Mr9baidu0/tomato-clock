const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  loadData: () => ipcRenderer.invoke('load-data'),
  saveData: (data) => ipcRenderer.invoke('save-data', data),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  addHistory: (record) => ipcRenderer.invoke('add-history', record),
  showNotification: (opts) => ipcRenderer.invoke('show-notification', opts),
  updateTray: (text) => ipcRenderer.invoke('update-tray', text)
});
