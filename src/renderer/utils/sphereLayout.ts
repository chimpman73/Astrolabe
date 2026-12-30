import { CelestialObject, CrystalSphere } from '../../types/astrolabe';
import { ScaleManager } from './ScaleManager';

export const NAV_CHART_LAYOUT_RATIOS = Object.freeze({
  TOP_MARGIN: 1.15,
  RIGHT_MARGIN: 1.375,
  LEFT_MARGIN: 2.184,
  DESK_PADDING: 1.06,
});

export interface ScrollBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  directoryStartX: number;
  directoryWidthPx: number;
  shellRadiusPx: number;
  parchmentRadiusPx: number;
  paddingPx: number;
}

/**
 * Returns the shell boundary multiplier configured for a Crystal Sphere.
 */
export function getShellScale(activeSphere: CrystalSphere | null | undefined): number {
  const isCustom =
    activeSphere?.shellBoundaryType === 'custom' ||
    activeSphere?.shellBoundaryType === 'relativeMargin';
  return isCustom ? (activeSphere?.shellCustomScale ?? 1.2) : 2.0;
}

/**
 * Builds a fast lookup index (by both id and name) for resolving primary bodies and groups.
 */
export function buildObjectIndex(allObjects: CelestialObject[]): Map<string, CelestialObject> {
  const index = new Map<string, CelestialObject>();
  for (const obj of allObjects) {
    if (obj.id) index.set(obj.id, obj);
    if (obj.name) index.set(obj.name, obj);
  }
  return index;
}

/**
 * Determines whether an object is a primary system body (orbits (0,0) or orbits a central body at distance 0).
 */
export function isPrimaryObject(
  obj: CelestialObject,
  allObjectsOrIndex: CelestialObject[] | Map<string, CelestialObject>
): boolean {
  const orbited = obj.orbitedObjectName;
  if (!orbited) return true;

  const parent =
    allObjectsOrIndex instanceof Map
      ? allObjectsOrIndex.get(orbited)
      : allObjectsOrIndex.find((p) => p.id === orbited || p.name === orbited);

  return Boolean(parent && !parent.orbitedObjectName && (parent.distanceOrbited || 0) === 0);
}

/**
 * Checks whether an object's owning group is hidden or restricted in the active view mode.
 */
export function isGroupHidden(
  groupKey: string | undefined,
  allObjectsOrIndex: CelestialObject[] | Map<string, CelestialObject>,
  viewMode: 'DM' | 'PC'
): boolean {
  if (!groupKey) return false;
  let group: CelestialObject | undefined;
  if (allObjectsOrIndex instanceof Map) {
    const candidate = allObjectsOrIndex.get(groupKey);
    if (candidate?.type === 'group') group = candidate;
  } else {
    group = allObjectsOrIndex.find(
      (o) => o.type === 'group' && (o.id === groupKey || o.name === groupKey)
    );
  }
  return group ? Boolean(group.isHidden || (viewMode !== 'DM' && group.isDMOnly)) : false;
}

/**
 * Filters system objects to those visible on map canvases under the given DM/PC view mode.
 */
export function getVisibleSystemObjects(
  allObjects: CelestialObject[],
  viewMode: 'DM' | 'PC'
): CelestialObject[] {
  const index = buildObjectIndex(allObjects);
  return allObjects.filter(
    (o) =>
      o.type !== 'group' &&
      !o.isHidden &&
      (viewMode === 'DM' || !o.isDMOnly) &&
      !isGroupHidden(o.groupId || o.groupName, index, viewMode)
  );
}

/**
 * Calculates the maximum physical reach (AU) among primary objects that affect the shell boundary.
 */
export function calculateMaxPrimaryReachAU(
  objects: CelestialObject[],
  isPrimaryFn?: (obj: CelestialObject) => boolean
): number {
  const index = isPrimaryFn ? null : buildObjectIndex(objects);
  let maxDist = 0.1;

  for (const o of objects) {
    if (o.type === 'note' || o.type === 'legend' || o.type === 'constellation' || o.type === 'group') {
      continue;
    }
    const primary = isPrimaryFn ? isPrimaryFn(o) : isPrimaryObject(o, index!);
    if (!primary || o.affectsShellBoundary === false) continue;

    const reach = ScaleManager.getPhysicalReachAU(o);
    if (reach > maxDist) maxDist = reach;
  }

  return maxDist;
}

/**
 * Calculates the Crystal Sphere shell radius in AU.
 */
export function calculateShellRadiusAU(
  activeSphere: CrystalSphere | null | undefined,
  objects: CelestialObject[],
  isPrimaryFn?: (obj: CelestialObject) => boolean
): number {
  return calculateMaxPrimaryReachAU(objects, isPrimaryFn) * getShellScale(activeSphere);
}

/**
 * Computes the parchment scroll bounds in canvas pixels around a projected system center.
 */
export function calculateNavChartScrollBounds(
  shellRadiusPx: number,
  centerProj: { x: number; y: number }
): ScrollBounds {
  const topMargin = shellRadiusPx * NAV_CHART_LAYOUT_RATIOS.TOP_MARGIN + 20;
  const rightMargin = shellRadiusPx * NAV_CHART_LAYOUT_RATIOS.RIGHT_MARGIN - 10;
  const leftMargin = shellRadiusPx * NAV_CHART_LAYOUT_RATIOS.LEFT_MARGIN;

  const directoryStartX = centerProj.x - leftMargin + 20;
  const directoryWidthPx = leftMargin - shellRadiusPx - 20;

  return {
    x: centerProj.x - leftMargin,
    y: centerProj.y - topMargin,
    width: leftMargin + rightMargin,
    height: topMargin * 2,
    directoryStartX,
    directoryWidthPx,
    shellRadiusPx,
    parchmentRadiusPx: shellRadiusPx,
    paddingPx: 0,
  };
}

/**
 * Culls secondary sub-orbiters whose orbit radius is smaller than their parent's visual radius.
 */
export function cullSubOrbiters(
  visibleObjects: CelestialObject[],
  allObjects: CelestialObject[],
  zoom: number,
  isPrimary: (obj: CelestialObject) => boolean
): CelestialObject[] {
  const index = buildObjectIndex(allObjects);
  const culledNames = new Set<string>();

  for (const obj of visibleObjects) {
    if (obj.orbitedObjectName && obj.orbitedObjectName !== obj.name && !isPrimary(obj)) {
      const orbitRadiusPx = (obj.distanceOrbited || 0) * zoom;
      const parent = index.get(obj.orbitedObjectName);
      let cullThreshold = 10;
      if (parent) {
        const parentSize = ScaleManager.getNavChartVisualRadius(
          parent.sizeClass || 'D',
          parent.physicalSize || 1000,
          parent.sizeUnit || 'miles',
          zoom
        );
        cullThreshold = parentSize + 5;
      }
      if (orbitRadiusPx < cullThreshold) {
        culledNames.add(obj.name);
      }
    }
  }

  return visibleObjects.filter((obj) => !culledNames.has(obj.name));
}
