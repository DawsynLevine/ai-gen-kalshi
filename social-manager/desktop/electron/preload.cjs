// The only bridge between the page and Electron. The page gets the API token and a few actions, nothing else.
const { contextBridge, ipcRenderer } = require('electron');

const config = ipcRenderer.sendSync('config:get');

contextBridge.exposeInMainWorld('desktop', {
  token: config.token,
  apiBase: config.apiBase,
  os: config.platform,
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (s) => ipcRenderer.invoke('settings:save', s),
  pickFolder: () => ipcRenderer.invoke('pick-folder'),
});
