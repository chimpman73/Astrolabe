import { StateCreator } from 'zustand';
import { CrystalSphere, SaveFileInfo } from '../../../types/astrolabe';
import { migrateToV2 } from '../../utils/sphereMigration';
import type { SystemState } from '../useSystemStore';

export interface PersistenceSlice {
  saveDirectory: string | null;
  savesList: SaveFileInfo[];

  setSaveDirectory: (dirPath: string) => Promise<void>;
  loadSavesList: () => Promise<void>;
  loadSphere: (filePath: string) => Promise<boolean>;
  saveCurrentSphere: () => Promise<boolean>;
}

function getErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : String(err || fallback);
}

export const createPersistenceSlice: StateCreator<SystemState, [], [], PersistenceSlice> = (
  set,
  get
) => ({
  saveDirectory: null,
  savesList: [],

  setSaveDirectory: async (dirPath) => {
    let resolvedPath = dirPath;
    if (resolvedPath.includes('.asar') && window.astrolabeAPI) {
      try {
        const res = await window.astrolabeAPI.getDefaultSaveDirectory();
        if (res.success && res.data) {
          resolvedPath = res.data;
        }
      } catch (err: unknown) {
        console.error('Failed to auto-correct .asar path', err);
      }
    }

    localStorage.setItem('astrolabe_save_dir', resolvedPath);
    set({ saveDirectory: resolvedPath });
    await get().loadSavesList();
  },

  loadSavesList: async () => {
    const { saveDirectory } = get();
    if (!saveDirectory || !window.astrolabeAPI) return;

    try {
      const res = await window.astrolabeAPI.listSavesDirectory(saveDirectory);
      if (res.success && res.data) {
        set({ savesList: res.data });
      } else {
        get().setToastMessage({ type: 'error', text: res.error || 'Failed to list directory' });
      }
    } catch (err: unknown) {
      get().setToastMessage({
        type: 'error',
        text: getErrorMessage(err, 'Error accessing directory'),
      });
    }
  },

  loadSphere: async (filePath) => {
    if (!window.astrolabeAPI) return false;

    try {
      const res = await window.astrolabeAPI.loadJsonFile(filePath);
      if (res.success && res.data) {
        const migratedSphere = migrateToV2(res.data);
        set({
          activeSphere: migratedSphere,
          currentSystemDate: migratedSphere.currentSystemDate || 0,
          selectedObjectId: null,
        });
        localStorage.setItem('astrolabe_last_loaded_file', filePath);
        return true;
      }
      get().setToastMessage({ type: 'error', text: res.error || 'Failed to load system' });
    } catch (err: unknown) {
      get().setToastMessage({
        type: 'error',
        text: getErrorMessage(err, 'Error loading file'),
      });
    }
    return false;
  },

  saveCurrentSphere: async () => {
    const { activeSphere, saveDirectory, currentSystemDate } = get();
    if (!activeSphere || !saveDirectory || !window.astrolabeAPI) return false;

    const dataToSave: CrystalSphere = {
      ...activeSphere,
      currentSystemDate,
    };

    const fileName = `${dataToSave.sphereName.toLowerCase().replace(/[^a-z0-9]/g, '_')}.json`;
    const sep = saveDirectory.includes('\\') ? '\\' : '/';
    const cleanDir = saveDirectory.replace(/[\\/]+$/, '');
    const filePath = `${cleanDir}${sep}${fileName}`;

    try {
      const res = await window.astrolabeAPI.saveJsonFile(filePath, dataToSave);
      if (res.success) {
        localStorage.setItem('astrolabe_last_loaded_file', filePath);
        await get().loadSavesList();
        return true;
      }
      get().setToastMessage({ type: 'error', text: res.error || 'Failed to save system' });
    } catch (err: unknown) {
      get().setToastMessage({
        type: 'error',
        text: getErrorMessage(err, 'Error saving file'),
      });
    }
    return false;
  },
});
