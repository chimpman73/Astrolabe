const { ipcMain } = require('electron');
const { IPC_INVOKE_CHANNELS, assertValidIpcResponse } = require('./ipcContract');

class IpcController {
  #fileService;
  #shapeRepository;
  #dialogService;
  #shapeGeneratorService;
  #registeredChannels = new Set();

  constructor({ fileService, shapeRepository, dialogService, shapeGeneratorService }) {
    this.#fileService = fileService;
    this.#shapeRepository = shapeRepository;
    this.#dialogService = dialogService;
    this.#shapeGeneratorService = shapeGeneratorService;
  }

  #registerHandler(channel, handler) {
    this.#registeredChannels.add(channel);
    ipcMain.handle(channel, async (event, ...args) => {
      try {
        const result = await handler(event, ...args);
        return assertValidIpcResponse(channel, result);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return { success: false, error: message, code: 'ERR_IPC_HANDLER_FAILED' };
      }
    });
  }

  #verifyContractAtStartup() {
    const expectedChannels = Object.values(IPC_INVOKE_CHANNELS);
    const missing = expectedChannels.filter((ch) => !this.#registeredChannels.has(ch));
    if (missing.length > 0) {
      throw new Error(`IPC startup contract verification failed. Missing handlers: ${missing.join(', ')}`);
    }
  }

  init() {
    const C = IPC_INVOKE_CHANNELS;

    // Dialog & Save Persistence
    this.#registerHandler(C.SELECT_SAVE_DIRECTORY, () =>
      this.#dialogService.selectSaveDirectory((dir) => this.#fileService.approveSaveDir(dir))
    );
    this.#registerHandler(C.LIST_SAVES_DIRECTORY, (_event, dirPath) => {
      if (typeof dirPath !== 'string' || !dirPath.trim()) {
        return { success: false, error: 'Valid directory path is required.', code: 'ERR_INVALID_INPUT' };
      }
      return this.#fileService.listSavesDirectory(dirPath);
    });
    this.#registerHandler(C.LOAD_JSON_FILE, (_event, filePath) => {
      if (typeof filePath !== 'string' || !filePath.trim()) {
        return { success: false, error: 'Valid file path is required.', code: 'ERR_INVALID_INPUT' };
      }
      return this.#fileService.loadJsonFile(filePath);
    });
    this.#registerHandler(C.SAVE_JSON_FILE, (_event, payload) => {
      if (!payload || typeof payload !== 'object' || typeof payload.filePath !== 'string' || payload.data === undefined) {
        return { success: false, error: 'Invalid save payload.', code: 'ERR_INVALID_INPUT' };
      }
      return this.#fileService.saveJsonFile(payload.filePath, payload.data);
    });
    this.#registerHandler(C.EXPORT_PNG_FILE, (_event, payload) => {
      if (!payload || typeof payload !== 'object' || typeof payload.dataUrl !== 'string') {
        return { success: false, error: 'Invalid export payload.', code: 'ERR_INVALID_INPUT' };
      }
      return this.#dialogService.exportPngFile(payload.dataUrl, payload.defaultName);
    });
    this.#registerHandler(C.GET_DEFAULT_SAVE_DIRECTORY, () => this.#fileService.getDefaultSaveDirectory());

    // Shape Repository
    this.#registerHandler(C.LIST_SHAPES_DIRECTORY, () => this.#shapeRepository.listShapesDirectory());
    this.#registerHandler(C.LOAD_SHAPE, (_event, shapeName) => {
      if (typeof shapeName !== 'string' || !shapeName.trim()) {
        return { success: false, error: 'Valid shape name is required.', code: 'ERR_INVALID_INPUT' };
      }
      return this.#shapeRepository.loadShape(shapeName);
    });
    this.#registerHandler(C.LOAD_SHAPE_SKELETON, (_event, shapeName) => {
      if (typeof shapeName !== 'string' || !shapeName.trim()) {
        return { success: false, error: 'Valid shape name is required.', code: 'ERR_INVALID_INPUT' };
      }
      return this.#shapeRepository.loadShapeSkeleton(shapeName);
    });
    this.#registerHandler(C.SAVE_CUSTOM_SHAPE, (_event, payload) => {
      if (!payload || typeof payload !== 'object' || typeof payload.shapeName !== 'string' || typeof payload.svgContent !== 'string') {
        return { success: false, error: 'Invalid custom shape payload.', code: 'ERR_INVALID_INPUT' };
      }
      return this.#shapeRepository.saveCustomShape(payload.shapeName, payload.svgContent, payload.skeletonData);
    });
    this.#registerHandler(C.DELETE_CUSTOM_SHAPE, (_event, shapeName) => {
      if (typeof shapeName !== 'string' || !shapeName.trim()) {
        return { success: false, error: 'Valid shape name is required.', code: 'ERR_INVALID_INPUT' };
      }
      return this.#shapeRepository.deleteCustomShape(shapeName);
    });

    // Shape Generation & Image Selection
    this.#registerHandler(C.GENERATE_IMAGE_FROM_PROMPT, (_event, data) => {
      if (!data || typeof data !== 'object') {
        return { success: false, error: 'Invalid generation payload.', code: 'ERR_INVALID_INPUT' };
      }
      return this.#shapeGeneratorService.generateImageFromPrompt(data);
    });
    this.#registerHandler(C.TRACE_AND_SKELETONIZE, (_event, data) => {
      if (!data || typeof data !== 'object') {
        return { success: false, error: 'Invalid trace payload.', code: 'ERR_INVALID_INPUT' };
      }
      return this.#shapeGeneratorService.traceAndSkeletonize(data);
    });
    this.#registerHandler(C.SELECT_IMAGE_FILE, () => this.#dialogService.selectImageFile());

    this.#verifyContractAtStartup();
  }
}

module.exports = IpcController;
