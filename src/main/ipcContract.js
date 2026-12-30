/**
 * Canonical IPC channel manifest shared between preload.js and IpcController.js.
 * Verified at startup by IpcController.init() to ensure every exposed channel has
 * a registered handler and every handler returns a valid IpcResponse<T>.
 */
const IPC_INVOKE_CHANNELS = Object.freeze({
  SELECT_SAVE_DIRECTORY: 'select-save-directory',
  LIST_SAVES_DIRECTORY: 'list-saves-directory',
  LOAD_JSON_FILE: 'load-json-file',
  SAVE_JSON_FILE: 'save-json-file',
  EXPORT_PNG_FILE: 'export-png-file',
  GET_DEFAULT_SAVE_DIRECTORY: 'get-default-save-directory',
  LIST_SHAPES_DIRECTORY: 'list-shapes-directory',
  LOAD_SHAPE: 'load-shape',
  LOAD_SHAPE_SKELETON: 'load-shape-skeleton',
  SAVE_CUSTOM_SHAPE: 'save-custom-shape',
  DELETE_CUSTOM_SHAPE: 'delete-custom-shape',
  GENERATE_IMAGE_FROM_PROMPT: 'generate-image-from-prompt',
  TRACE_AND_SKELETONIZE: 'trace-and-skeletonize',
  SELECT_IMAGE_FILE: 'select-image-file',
});

const IPC_EVENT_CHANNELS = Object.freeze({
  BACKEND_ERROR: 'backend-error',
  MENU_ACTION: 'menu-action',
});

function assertValidIpcResponse(channel, response) {
  if (!response || typeof response !== 'object' || typeof response.success !== 'boolean') {
    throw new Error(
      `IPC contract violation on channel "${channel}": handler must return { success: boolean, data?, error?, code? }.`
    );
  }
  return response;
}

module.exports = {
  IPC_INVOKE_CHANNELS,
  IPC_EVENT_CHANNELS,
  assertValidIpcResponse,
};
