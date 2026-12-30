const fs = require('fs');
const path = require('path');
const { dialog } = require('electron');

class DialogService {
  #appManager;

  constructor(appManager) {
    this.#appManager = appManager;
  }

  async selectSaveDirectory(onApproved) {
    try {
      const mainWindow = this.#appManager.getMainWindow();
      const result = await dialog.showOpenDialog(mainWindow || undefined, {
        title: 'Select Crystal Sphere Saves Directory',
        properties: ['openDirectory', 'createDirectory'],
      });

      if (result.canceled || result.filePaths.length === 0) {
        return { success: false, error: 'User canceled directory selection.', code: 'ERR_USER_CANCELED' };
      }

      if (typeof onApproved === 'function') {
        await onApproved(result.filePaths[0]);
      }
      return { success: true, data: result.filePaths[0] };
    } catch (err) {
      return { success: false, error: err.message, code: 'ERR_UNKNOWN_DIALOG' };
    }
  }

  async selectImageFile() {
    try {
      const mainWindow = this.#appManager.getMainWindow();
      const result = await dialog.showOpenDialog(mainWindow || undefined, {
        title: 'Select Source Image for Tracing',
        filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp'] }],
        properties: ['openFile'],
      });

      if (result.canceled || result.filePaths.length === 0) {
        return { success: false, error: 'User canceled file selection.', code: 'ERR_USER_CANCELED' };
      }

      const buffer = await fs.promises.readFile(result.filePaths[0]);
      const base64Data = buffer.toString('base64');
      const filename = path.basename(result.filePaths[0]);

      return { success: true, data: { base64Data, filename } };
    } catch (err) {
      return { success: false, error: err.message, code: 'ERR_FILE_READ_FAILED' };
    }
  }

  async exportPngFile(dataUrl, defaultName) {
    try {
      if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/png;base64,')) {
        return { success: false, error: 'Invalid PNG data URL.', code: 'ERR_INVALID_INPUT' };
      }

      const mainWindow = this.#appManager.getMainWindow();
      const result = await dialog.showSaveDialog(mainWindow || undefined, {
        title: 'Export Map as PNG',
        defaultPath: defaultName || 'crystal_sphere.png',
        filters: [{ name: 'Images', extensions: ['png'] }],
      });

      if (result.canceled || !result.filePath) {
        return { success: false, error: 'User canceled export.', code: 'ERR_USER_CANCELED' };
      }

      const base64Data = dataUrl.replace(/^data:image\/png;base64,/, '');
      const buffer = Buffer.from(base64Data, 'base64');

      await fs.promises.writeFile(result.filePath, buffer);
      return { success: true, data: result.filePath };
    } catch (err) {
      return { success: false, error: err.message, code: 'ERR_EXPORT_FAILED' };
    }
  }
}

module.exports = DialogService;
