const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    saveAppeal: (appeal) => ipcRenderer.invoke('save-appeal', appeal),
    getAllAppeals: () => ipcRenderer.invoke('get-all-appeals'),
    clearAllAppeals: () => ipcRenderer.invoke('clear-all-appeals'),
    exportDatabase: (data) => ipcRenderer.invoke('export-database', data),
    importDatabase: (fileContent) => ipcRenderer.invoke('import-database', fileContent)
});