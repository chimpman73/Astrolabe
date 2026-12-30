import { StateCreator } from 'zustand';
import { ToastMessage } from '../../../types/astrolabe';
import { ParchmentDecoration } from '../../../types/renderer';
import { generateParchmentDecorations } from '../../utils/parchmentDecorations';
import type { SystemState } from '../useSystemStore';

export interface UiSlice {
  bookmarkBackgroundMode: 'light' | 'dark';
  bookmarkShowShell: boolean;
  bookmarkShowDistance: boolean;
  toastMessage: ToastMessage | null;
  viewMode: 'PC' | 'DM';
  decorations: ParchmentDecoration[];
  selectedObjectId: string | null;
  customShapeWizardOpen: boolean;
  customShapeWizardMode: 'create' | 'edit';

  setBookmarkBackgroundMode: (mode: 'light' | 'dark') => void;
  setBookmarkShowShell: (show: boolean) => void;
  setBookmarkShowDistance: (show: boolean) => void;
  setToastMessage: (toast: ToastMessage | null) => void;
  setViewMode: (mode: 'PC' | 'DM') => void;
  generateDecorations: (maxRadius: number) => void;
  clearDecorations: () => void;
  setSelectedObjectId: (id: string | null) => void;
  setCustomShapeWizard: (open: boolean, mode?: 'create' | 'edit') => void;
}

let toastTimeoutId: ReturnType<typeof setTimeout> | null = null;

export const createUiSlice: StateCreator<SystemState, [], [], UiSlice> = (set) => ({
  bookmarkBackgroundMode: 'dark',
  bookmarkShowShell: true,
  bookmarkShowDistance: true,
  toastMessage: null,
  viewMode: 'PC',
  decorations: [],
  selectedObjectId: null,
  customShapeWizardOpen: false,
  customShapeWizardMode: 'create',

  setBookmarkBackgroundMode: (mode) => set({ bookmarkBackgroundMode: mode }),
  setBookmarkShowShell: (show) => set({ bookmarkShowShell: show }),
  setBookmarkShowDistance: (show) => set({ bookmarkShowDistance: show }),
  setViewMode: (mode) => set({ viewMode: mode }),
  setSelectedObjectId: (id) => set({ selectedObjectId: id }),
  setCustomShapeWizard: (open, mode = 'create') =>
    set({ customShapeWizardOpen: open, customShapeWizardMode: mode }),

  generateDecorations: (maxRadius) =>
    set({ decorations: generateParchmentDecorations(maxRadius) }),
  clearDecorations: () => set({ decorations: [] }),

  setToastMessage: (toast) => {
    if (toastTimeoutId !== null) {
      clearTimeout(toastTimeoutId);
      toastTimeoutId = null;
    }
    set({ toastMessage: toast });
    if (toast) {
      toastTimeoutId = setTimeout(() => {
        toastTimeoutId = null;
        set({ toastMessage: null });
      }, 3500);
    }
  },
});
