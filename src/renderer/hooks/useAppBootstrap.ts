import { useEffect } from 'react';
import { useSystemStore } from '../store/useSystemStore';
import { shapeManager } from '../utils/ShapeManager';

const REQUIRED_PRELOAD_METHODS = [
  'selectSaveDirectory',
  'listSavesDirectory',
  'loadJsonFile',
  'saveJsonFile',
  'exportPngFile',
  'getDefaultSaveDirectory',
  'listShapesDirectory',
  'loadShape',
  'loadShapeSkeleton',
  'saveCustomShape',
  'deleteCustomShape',
  'generateImageFromPrompt',
  'traceAndSkeletonize',
  'selectImageFile',
  'onBackendError',
  'onMenuAction',
] as const;

interface UseAppBootstrapParams {
  onOpenModal: () => void;
  onSaveAsModal: () => void;
  onSaveFile: () => Promise<void>;
}

/**
 * Orchestrates Electron preload verification, save directory initialization,
 * ShapeManager loading, auto-loading the last opened sphere, and IPC listeners.
 */
export function useAppBootstrap({
  onOpenModal,
  onSaveAsModal,
  onSaveFile,
}: UseAppBootstrapParams): void {
  const activeSphere = useSystemStore((s) => s.activeSphere);
  const savesList = useSystemStore((s) => s.savesList);
  const setSaveDirectory = useSystemStore((s) => s.setSaveDirectory);
  const loadSphere = useSystemStore((s) => s.loadSphere);

  // Verify Electron preload IPC contract on startup
  useEffect(() => {
    const api = window.astrolabeAPI;
    if (!api) return;
    const missing = REQUIRED_PRELOAD_METHODS.filter((m) => typeof api[m] !== 'function');
    if (missing.length > 0) {
      useSystemStore.getState().setToastMessage({
        type: 'error',
        text: `IPC Contract Mismatch: missing preload methods (${missing.join(', ')})`,
      });
    }
  }, []);

  // Auto-select stored or default save directory on startup
  useEffect(() => {
    const initDir = async () => {
      const stored = localStorage.getItem('astrolabe_save_dir');
      if (stored && window.astrolabeAPI) {
        const probe = await window.astrolabeAPI.listSavesDirectory(stored);
        if (probe.success) {
          await setSaveDirectory(stored);
          return;
        }
        localStorage.removeItem('astrolabe_save_dir');
      } else if (stored) {
        await setSaveDirectory(stored);
        return;
      }

      if (window.astrolabeAPI) {
        try {
          const res = await window.astrolabeAPI.getDefaultSaveDirectory();
          if (res.success && res.data) {
            await setSaveDirectory(res.data);
          } else if (!res.success && res.error) {
            useSystemStore.getState().setToastMessage({
              type: 'error',
              text: res.error || 'Failed to get default directory',
            });
          }
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          useSystemStore.getState().setToastMessage({
            type: 'error',
            text: msg || 'IPC error getting default directory',
          });
        }
      }
    };
    initDir();
  }, [setSaveDirectory]);

  // Listen for global backend errors
  useEffect(() => {
    if (!window.astrolabeAPI?.onBackendError) return;
    const unsubscribe = window.astrolabeAPI.onBackendError((data) => {
      useSystemStore.getState().setToastMessage({
        type: 'error',
        text: `[${data.type}] ${data.message}`,
      });
    });
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  // Initialize ShapeManager
  useEffect(() => {
    shapeManager.init().catch((err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      useSystemStore.getState().setToastMessage({
        type: 'error',
        text: `Shape Directory Init Failure: ${msg}`,
      });
    });
  }, []);

  // Auto-load last opened sphere if directory is populated and no sphere is active
  useEffect(() => {
    if (savesList.length > 0 && !activeSphere) {
      const lastLoaded = localStorage.getItem('astrolabe_last_loaded_file');
      const normalize = (p: string) => p.replace(/\\/g, '/').toLowerCase();

      if (lastLoaded) {
        const match = savesList.find((s) => normalize(s.fullPath) === normalize(lastLoaded));
        if (match) {
          loadSphere(match.fullPath);
          return;
        }
      }
      loadSphere(savesList[0].fullPath);
    }
  }, [savesList, activeSphere, loadSphere]);

  // Listen for native Electron application menu actions
  useEffect(() => {
    if (!window.astrolabeAPI?.onMenuAction) return;
    const unsubscribe = window.astrolabeAPI.onMenuAction((action) => {
      if (action === 'new-file') {
        useSystemStore.getState().createNewSphere();
      } else if (action === 'open-file') {
        onOpenModal();
      } else if (action === 'save-as') {
        onSaveAsModal();
      } else if (action === 'new-custom-shape') {
        useSystemStore.getState().setCustomShapeWizard(true, 'create');
      } else if (action === 'edit-custom-shape') {
        useSystemStore.getState().setCustomShapeWizard(true, 'edit');
      } else if (action === 'save-file') {
        void onSaveFile();
      }
    });
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [onOpenModal, onSaveAsModal, onSaveFile]);
}
