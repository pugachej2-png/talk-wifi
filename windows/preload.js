'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  cmd: (name, args) => ipcRenderer.invoke('cmd', name, args),
  onState: (cb) => ipcRenderer.on('state', (_e, s) => cb(s)),
  onSignal: (cb) => ipcRenderer.on('signal', (_e, m) => cb(m)),
});
