import { StateCreator } from 'zustand';
import {
  CrystalSphere,
  CelestialObject,
  ICelestialBase,
  IPhysicalBody,
  IPhenomenon,
  IConstellation,
  IMapOverlay,
  IGroup,
} from '../../../types/astrolabe';
import { getAllSystemObjects } from '../../utils/orbitMath';
import { generateId } from '../../utils/sphereMigration';
import type { SystemState } from '../useSystemStore';

export type SphereMetaUpdate = Partial<
  Omit<
    CrystalSphere,
    'objects' | 'groups' | 'celestialBodies' | 'phenomena' | 'constellations' | 'mapOverlays'
  >
>;

export interface SphereSlice {
  activeSphere: CrystalSphere | null;
  currentSystemDate: number;

  createNewSphere: () => Promise<void>;
  setCurrentSystemDate: (date: number) => void;
  advanceSystemDate: (days: number) => void;
  updateCelestialObject: (id: string, updated: Partial<CelestialObject>) => void;
  addCelestialObject: (object: CelestialObject) => void;
  removeCelestialObject: (id: string) => void;
  reorderCelestialObject: (draggedId: string, targetId: string) => void;
  updateActiveSphereMeta: (meta: SphereMetaUpdate) => void;
}

export const createSphereSlice: StateCreator<SystemState, [], [], SphereSlice> = (set, get) => ({
  activeSphere: null,
  currentSystemDate: 0,

  createNewSphere: async () => {
    const defaultSphere: CrystalSphere = {
      version: 2,
      sphereName: 'Untitled System',
      campaignYear: 1000,
      campaignDay: 1,
      epoch: 'AC',
      currentSystemDate: 0,
      groups: [],
      celestialBodies: [],
      phenomena: [],
      constellations: [],
      mapOverlays: [],
    };

    set({
      activeSphere: defaultSphere,
      currentSystemDate: 0,
      selectedObjectId: null,
    });
  },

  setCurrentSystemDate: (date) => set({ currentSystemDate: date }),

  advanceSystemDate: (days) => {
    get().setCurrentSystemDate(get().currentSystemDate + days);
  },

  updateCelestialObject: (id, updated) => {
    const { activeSphere } = get();
    if (!activeSphere) return;

    const replaceInArray = <T extends ICelestialBase>(arr: T[]): T[] => {
      const idx = arr.findIndex((o) => o.id === id);
      if (idx === -1) return arr;
      const newArr = [...arr];
      newArr[idx] = { ...newArr[idx], ...updated };
      return newArr;
    };

    set({
      activeSphere: {
        ...activeSphere,
        groups: replaceInArray(activeSphere.groups || []),
        celestialBodies: replaceInArray(activeSphere.celestialBodies || []),
        phenomena: replaceInArray(activeSphere.phenomena || []),
        constellations: replaceInArray(activeSphere.constellations || []),
        mapOverlays: replaceInArray(activeSphere.mapOverlays || []),
      },
    });
  },

  addCelestialObject: (object) => {
    const { activeSphere } = get();
    if (!activeSphere) return;

    const objWithId: CelestialObject = object.id ? object : { ...object, id: generateId() };
    const newSphere: CrystalSphere = { ...activeSphere };

    if (objWithId.type === 'group') {
      newSphere.groups = [...(newSphere.groups || []), objWithId as IGroup];
    } else if (objWithId.type === 'cloud') {
      newSphere.phenomena = [...(newSphere.phenomena || []), objWithId as IPhenomenon];
    } else if (objWithId.type === 'constellation') {
      newSphere.constellations = [...(newSphere.constellations || []), objWithId as IConstellation];
    } else if (objWithId.type === 'note' || objWithId.type === 'legend') {
      newSphere.mapOverlays = [...(newSphere.mapOverlays || []), objWithId as IMapOverlay];
    } else {
      newSphere.celestialBodies = [...(newSphere.celestialBodies || []), objWithId as IPhysicalBody];
    }

    newSphere.objectOrder = [...(newSphere.objectOrder || []), objWithId.id];
    set({ activeSphere: newSphere });
  },

  removeCelestialObject: (id) => {
    const { activeSphere } = get();
    if (!activeSphere) return;

    const filterArray = <T extends ICelestialBase>(arr: T[]): T[] => arr.filter((o) => o.id !== id);

    set({
      activeSphere: {
        ...activeSphere,
        groups: filterArray(activeSphere.groups || []),
        celestialBodies: filterArray(activeSphere.celestialBodies || []),
        phenomena: filterArray(activeSphere.phenomena || []),
        constellations: filterArray(activeSphere.constellations || []),
        mapOverlays: filterArray(activeSphere.mapOverlays || []),
        objectOrder: (activeSphere.objectOrder || []).filter((oId) => oId !== id),
      },
      selectedObjectId: get().selectedObjectId === id ? null : get().selectedObjectId,
    });
  },

  reorderCelestialObject: (draggedId, targetId) => {
    const { activeSphere } = get();
    if (!activeSphere) return;

    const allObjects = getAllSystemObjects(activeSphere);
    let currentOrder = activeSphere.objectOrder || allObjects.map((o) => o.id);

    const missing = allObjects.map((o) => o.id).filter((id) => !currentOrder.includes(id));
    if (missing.length > 0) {
      currentOrder = [...currentOrder, ...missing];
    }

    const draggedIdx = currentOrder.indexOf(draggedId);
    const targetIdx = currentOrder.indexOf(targetId);

    if (draggedIdx !== -1 && targetIdx !== -1 && draggedIdx !== targetIdx) {
      const newOrder = [...currentOrder];
      newOrder.splice(draggedIdx, 1);

      const newTargetIdx = newOrder.indexOf(targetId);
      if (draggedIdx < targetIdx) {
        newOrder.splice(newTargetIdx + 1, 0, draggedId);
      } else {
        newOrder.splice(newTargetIdx, 0, draggedId);
      }

      set({
        activeSphere: {
          ...activeSphere,
          objectOrder: newOrder,
        },
      });
    }
  },

  updateActiveSphereMeta: (meta) => {
    const { activeSphere } = get();
    if (!activeSphere) return;
    set({ activeSphere: { ...activeSphere, ...meta } });
  },
});
