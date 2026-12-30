const { contextBridge, ipcRenderer } = require('electron');

// Note: With sandbox: true, preload cannot require() local relative modules.
// Channel names here must match src/main/ipcContract.js (verified at startup).
contextBridge.exposeInMainWorld('astrolabeAPI', {
  selectSaveDirectory: () => ipcRenderer.invoke('select-save-directory'),
  listSavesDirectory: (dirPath) => ipcRenderer.invoke('list-saves-directory', dirPath),
  loadJsonFile: (filePath) => ipcRenderer.invoke('load-json-file', filePath),
  saveJsonFile: (filePath, data) => ipcRenderer.invoke('save-json-file', { filePath, data }),
  exportPngFile: (dataUrl, defaultName) => ipcRenderer.invoke('export-png-file', { dataUrl, defaultName }),
  getDefaultSaveDirectory: () => ipcRenderer.invoke('get-default-save-directory'),
  listShapesDirectory: () => ipcRenderer.invoke('list-shapes-directory'),
  loadShape: (shapeName) => ipcRenderer.invoke('load-shape', shapeName),
  loadShapeSkeleton: (shapeName) => ipcRenderer.invoke('load-shape-skeleton', shapeName),
  saveCustomShape: (data) => ipcRenderer.invoke('save-custom-shape', data),
  deleteCustomShape: (shapeName) => ipcRenderer.invoke('delete-custom-shape', shapeName),
  generateImageFromPrompt: (data) => ipcRenderer.invoke('generate-image-from-prompt', data),
  traceAndSkeletonize: (data) => ipcRenderer.invoke('trace-and-skeletonize', data),
  selectImageFile: () => ipcRenderer.invoke('select-image-file'),
  onBackendError: (callback) => {
    const listener = (_event, data) => callback(data);
    ipcRenderer.on('backend-error', listener);
    return () => ipcRenderer.removeListener('backend-error', listener);
  },
  onMenuAction: (callback) => {
    const listener = (_event, action) => callback(action);
    ipcRenderer.on('menu-action', listener);
    return () => ipcRenderer.removeListener('menu-action', listener);
  }
});
