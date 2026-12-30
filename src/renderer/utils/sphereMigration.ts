import {
  CrystalSphere,
  ICelestialBase,
  IGroup,
  IPhysicalBody,
  IPhenomenon,
  IConstellation,
  IMapOverlay,
} from '../../types/astrolabe';

export function generateId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : Math.random().toString(36).substring(2, 11);
}

/**
 * Migrates a legacy V1 CrystalSphere JSON payload (flat `objects` array) into the
 * V2 categorized schema (`groups`, `celestialBodies`, `phenomena`, `constellations`, `mapOverlays`).
 */
export function migrateToV2(v1Data: any): CrystalSphere {
  if (v1Data.version === 2) return v1Data;

  const v2Sphere: CrystalSphere = {
    version: 2,
    sphereName: v1Data.sphereName || 'Untitled System',
    currentSystemDate: v1Data.currentSystemDate || 0,
    shellBoundaryType: v1Data.shellBoundaryType || 'double',
    shellCustomScale: v1Data.shellCustomScale,
    orbitalDrawStrength: v1Data.orbitalDrawStrength,
    navChartPlanetSizeOffset: v1Data.navChartPlanetSizeOffset,
    navTitleStrike: v1Data.navTitleStrike,
    groups: [],
    celestialBodies: [],
    phenomena: [],
    constellations: [],
    mapOverlays: [],
  };

  v2Sphere.campaignYear = v1Data.campaignYear !== undefined ? v1Data.campaignYear : 1000;
  v2Sphere.campaignDay = v1Data.campaignDay !== undefined ? v1Data.campaignDay : 1;
  v2Sphere.epoch = v1Data.epoch || 'AC';
  v2Sphere.currentSystemDate = v1Data.currentSystemDate || 0;

  const oldObjects = v1Data.objects || [];

  const nameToId = new Map<string, string>();
  oldObjects.forEach((obj: any) => {
    const id = generateId();
    nameToId.set(obj.name, id);
    obj.id = id;
  });

  oldObjects.forEach((obj: any) => {
    const base: any = {
      id: obj.id,
      name: obj.name,
      type: obj.type,
      description: obj.description || '',
      isHidden: obj.isHidden,
      isDMOnly: obj.isDMOnly,
      groupId: obj.groupName,
      orbitedObjectName: obj.orbitedObjectName,
    };

    if (obj.type === 'group') {
      v2Sphere.groups!.push(base as IGroup);
    } else if (obj.type === 'cloud') {
      v2Sphere.phenomena!.push({
        ...base,
        distanceOrbited: obj.distanceOrbited || 0,
        initialAngle: obj.initialAngle || 0,
        orbitalPeriodDays: obj.orbitalPeriodDays,
        orbitEccentricity: obj.orbitEccentricity,
        orbitRotation: obj.orbitRotation,
        isStationary: obj.isStationary,
        orbitDirection: obj.orbitDirection,
        affectsShellBoundary: obj.affectsShellBoundary ?? true,
        arcDegrees: obj.arcDegrees,
        cloudTransparency: obj.cloudTransparency,
        cloudiness: obj.cloudiness,
        cloudObjectShape: obj.cloudObjectShape,
        cloudObjectSizeClass: obj.cloudObjectSizeClass,
        cloudObjectPhysicalSize: obj.cloudObjectPhysicalSize || obj.cloudObjectSize,
        cloudObjectDensity: obj.cloudObjectDensity,
        cloudObjectCustomShapeName: obj.cloudObjectCustomShapeName,
        cloudObjectShapeRotation: obj.cloudObjectShapeRotation,
      } as IPhenomenon);
    } else if (obj.type === 'constellation') {
      v2Sphere.constellations!.push({
        ...base,
        customShapeName: obj.customShapeName,
        arcDegrees: obj.arcDegrees,
        elementAffinity: obj.elementAffinity,
        constellationDetail: obj.constellationDetail,
        constellationStarCount: obj.constellationStarCount,
        constellationStarMinSizeClass: obj.constellationStarMinSizeClass,
        constellationStarMaxSizeClass: obj.constellationStarMaxSizeClass,
        constellationStyle: obj.constellationStyle,
        constellationFillAlpha: obj.constellationFillAlpha,
        constellationFlipX: obj.constellationFlipX,
        initialAngle: obj.initialAngle,
        distanceOrbited: obj.distanceOrbited,
        orbitalPeriodDays: obj.orbitalPeriodDays,
        orbitEccentricity: obj.orbitEccentricity,
        orbitRotation: obj.orbitRotation,
        isStationary: obj.isStationary,
        orbitDirection: obj.orbitDirection,
        affectsShellBoundary: false,
        shapeRotation: obj.shapeRotation,
      } as IConstellation);
    } else if (obj.type === 'note' || obj.type === 'legend') {
      v2Sphere.mapOverlays!.push({
        ...base,
        noteDistanceAU: obj.noteDistanceAU || obj.distanceOrbited,
        noteAngle: obj.noteAngle || obj.initialAngle,
        noteRotation: obj.noteRotation,
        noteFontSize: obj.noteFontSize,
        noteFontFamily: obj.noteFontFamily,
        noteMaxWidth: obj.noteMaxWidth,
        noteMaxHeight: obj.noteMaxHeight,
        noteCorners: obj.noteCorners,
        legendType: obj.legendType,
        legendMode: obj.legendMode,
        legendDistanceAU: obj.legendDistanceAU || obj.distanceOrbited,
        legendAngle: obj.legendAngle || obj.initialAngle,
        legendFontSize: obj.legendFontSize,
        legendFontFamily: obj.legendFontFamily,
        legendScale: obj.legendScale,
      } as IMapOverlay);
    } else {
      v2Sphere.celestialBodies!.push({
        ...base,
        sizeClass: obj.sizeClass || 'D',
        physicalSize: obj.physicalSize || obj.size || 1000,
        sizeUnit: obj.sizeUnit || 'miles',
        distanceOrbited: obj.distanceOrbited || 0,
        initialAngle: obj.initialAngle || 0,
        orbitalPeriodDays: obj.orbitalPeriodDays,
        orbitEccentricity: obj.orbitEccentricity,
        orbitRotation: obj.orbitRotation,
        isStationary: obj.isStationary,
        orbitDirection: obj.orbitDirection,
        worldShape: obj.worldShape,
        customShapeName: obj.customShapeName,
        elementAffinity: obj.elementAffinity,
        affectsShellBoundary: obj.affectsShellBoundary ?? true,
        coronaSize: obj.coronaSize,
        coronaAlpha: obj.coronaAlpha,
        branchLevels: obj.branchLevels,
        branchDensity: obj.branchDensity,
        hasLeaves: obj.hasLeaves,
        branchBend: obj.branchBend,
        shapeRotation: obj.shapeRotation,
      } as IPhysicalBody);
    }
  });

  const findGroupIdByName = (name: string) => {
    const grp = v2Sphere.groups!.find((g) => g.name === name);
    return grp ? grp.id : undefined;
  };

  const updateGroupId = (arr: ICelestialBase[]) => {
    arr.forEach((obj) => {
      if (obj.groupId && !v2Sphere.groups!.find((g) => g.id === obj.groupId)) {
        obj.groupId = findGroupIdByName(obj.groupId);
      }
    });
  };

  updateGroupId(v2Sphere.celestialBodies!);
  updateGroupId(v2Sphere.phenomena!);
  updateGroupId(v2Sphere.constellations!);
  updateGroupId(v2Sphere.mapOverlays!);

  return v2Sphere;
}
