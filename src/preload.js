const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('shellyDiag', {
  detectDevice: (payload) => ipcRenderer.invoke('shelly:detect', payload),
  runSafeDiagnostics: (payload) => ipcRenderer.invoke('diagnostics:runSafe', payload),
  listActiveTests: (payload) => ipcRenderer.invoke('diagnostics:listActive', payload),
  runActiveTest: (payload) => ipcRenderer.invoke('diagnostics:runActive', payload),
  saveReport: (payload) => ipcRenderer.invoke('report:save', payload)
});
