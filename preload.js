const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('pokerdb', {
  call: (method, args) => ipcRenderer.invoke('pokerdb-call', method, args)
})
