import { CelestialObject, CelestialObjectType } from '../../types/astrolabe';
import { generateId } from './sphereMigration';

const PHYSICAL_BODY_TYPES: ReadonlySet<CelestialObjectType> = new Set([
  'star',
  'planet',
  'moon',
  'asteroid',
  'station',
  'living_world',
  'custom',
]);

/**
 * Normalizes type-transition updates so newly selected object types always
 * receive sensible defaults without mutating the caller's patch object.
 */
export function normalizeObjectUpdate(
  current: CelestialObject | undefined,
  updated: Partial<CelestialObject>
): Partial<CelestialObject> {
  const patch: Partial<CelestialObject> = { ...updated };

  if (patch.type === 'star') {
    patch.initialAngle = 0;
    patch.orbitalPeriodDays = 1;
  }

  if (patch.type === 'cloud') {
    patch.arcDegrees = patch.arcDegrees ?? current?.arcDegrees ?? 30;
    patch.cloudTransparency = patch.cloudTransparency ?? current?.cloudTransparency ?? 0.45;
    patch.cloudiness = patch.cloudiness ?? current?.cloudiness ?? 0.5;
    patch.cloudObjectShape = patch.cloudObjectShape ?? current?.cloudObjectShape ?? 'sphere';
    patch.cloudObjectCustomShapeName =
      patch.cloudObjectCustomShapeName ?? current?.cloudObjectCustomShapeName ?? '';
    patch.cloudObjectShapeRotation =
      patch.cloudObjectShapeRotation ?? current?.cloudObjectShapeRotation ?? 0;
  }

  if (patch.type === 'living_world') {
    patch.branchLevels = patch.branchLevels ?? current?.branchLevels ?? 2;
    patch.branchDensity = patch.branchDensity ?? current?.branchDensity ?? 3;
    patch.hasLeaves = patch.hasLeaves ?? current?.hasLeaves ?? true;
    patch.branchBend = patch.branchBend ?? current?.branchBend ?? 0.5;
  }

  if (patch.type === 'constellation') {
    patch.constellationDetail = patch.constellationDetail ?? current?.constellationDetail ?? 1;
    patch.constellationStarCount =
      patch.constellationStarCount ?? current?.constellationStarCount ?? 5;
    patch.constellationFlipX = patch.constellationFlipX ?? current?.constellationFlipX ?? false;
    patch.orbitedObjectName =
      patch.orbitedObjectName !== undefined
        ? patch.orbitedObjectName
        : (current?.orbitedObjectName ?? null);
    patch.distanceOrbited = patch.distanceOrbited ?? current?.distanceOrbited ?? 1.0;
    patch.initialAngle = patch.initialAngle ?? current?.initialAngle ?? 0;
    patch.orbitalPeriodDays = patch.orbitalPeriodDays ?? current?.orbitalPeriodDays ?? 365;
    patch.affectsShellBoundary = false;
  }

  return patch;
}

/**
 * Creates a new celestial object of the given type with appropriate defaults.
 */
export function createDefaultObject(
  type: CelestialObjectType,
  existingCount: number
): CelestialObject {
  const base = {
    id: generateId(),
    name: `New ${type.charAt(0).toUpperCase() + type.slice(1)} ${existingCount + 1}`,
    type,
    description: '',
  };

  if (PHYSICAL_BODY_TYPES.has(type)) {
    return {
      ...base,
      sizeClass: 'D',
      physicalSize: 1000,
      sizeUnit: 'miles',
      orbitedObjectName: null,
      distanceOrbited: 1.0,
      initialAngle: 0,
      orbitalPeriodDays: 365,
      affectsShellBoundary: true,
    } as CelestialObject;
  }

  if (type === 'cloud') {
    return {
      ...base,
      arcDegrees: 30,
      cloudTransparency: 0.45,
      cloudiness: 0.5,
      cloudObjectShape: 'sphere',
      cloudObjectSizeClass: 'A',
      cloudObjectPhysicalSize: 5,
      orbitedObjectName: null,
      distanceOrbited: 1.0,
      initialAngle: 0,
      cloudObjectCustomShapeName: '',
      cloudObjectShapeRotation: 0,
    } as CelestialObject;
  }

  if (type === 'constellation') {
    return {
      ...base,
      arcDegrees: 30,
      customShapeName: 'Aries',
      constellationFillAlpha: 0.2,
      constellationStyle: 'internal',
      constellationDetail: 1,
      constellationStarCount: 5,
      constellationStarMinSizeClass: 'A',
      constellationStarMaxSizeClass: 'C',
      orbitedObjectName: null,
      distanceOrbited: 1.0,
      initialAngle: 0,
      orbitalPeriodDays: 365,
      affectsShellBoundary: false,
    } as CelestialObject;
  }

  if (type === 'note' || type === 'legend') {
    return {
      ...base,
      noteDistanceAU: 0,
      noteAngle: 0,
      noteFontSize: 16,
      ...(type === 'note' ? { noteMaxWidth: 120 } : {}),
    } as CelestialObject;
  }

  return base as CelestialObject;
}

/**
 * Creates a new structural group with default metadata.
 */
export function createDefaultGroup(existingGroupCount: number): CelestialObject {
  return {
    id: generateId(),
    name: `New Group ${existingGroupCount + 1}`,
    type: 'group',
    description: 'A structural group for celestial bodies.',
    orbitedObjectName: null,
    distanceOrbited: 0,
    initialAngle: 0,
    orbitalPeriodDays: 0,
    affectsShellBoundary: false,
  } as CelestialObject;
}
