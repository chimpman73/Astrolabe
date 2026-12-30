import { create } from 'zustand';
import { createPersistenceSlice, PersistenceSlice } from './slices/persistenceSlice';
import { createSphereSlice, SphereSlice } from './slices/sphereSlice';
import { createUiSlice, UiSlice } from './slices/uiSlice';

export type SystemState = PersistenceSlice & SphereSlice & UiSlice;

export const useSystemStore = create<SystemState>()((...a) => ({
  ...createPersistenceSlice(...a),
  ...createSphereSlice(...a),
  ...createUiSlice(...a),
}));
