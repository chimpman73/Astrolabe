import { describe, it, expect } from 'vitest';
import {
  getShellScale,
  buildObjectIndex,
  isPrimaryObject,
  isGroupHidden,
  getVisibleSystemObjects,
  calculateShellRadiusAU,
  calculateNavChartScrollBounds,
} from '../sphereLayout';
import { CelestialObject, CrystalSphere } from '../../../types/astrolabe';

const sampleObjects: CelestialObject[] = [
  {
    id: 'g-secret',
    name: 'Secret Group',
    type: 'group',
    description: '',
    isDMOnly: true,
  },
  {
    id: 'sun',
    name: 'Sun',
    type: 'star',
    sizeClass: 'I',
    physicalSize: 1000000,
    sizeUnit: 'miles',
    description: '',
    orbitedObjectName: null,
    distanceOrbited: 0,
    initialAngle: 0,
  },
  {
    id: 'p1',
    name: 'Planet 1',
    type: 'planet',
    sizeClass: 'E',
    physicalSize: 8000,
    sizeUnit: 'miles',
    description: '',
    orbitedObjectName: 'Sun',
    distanceOrbited: 5,
    initialAngle: 0,
  },
  {
    id: 'm1',
    name: 'Moon 1',
    type: 'moon',
    sizeClass: 'C',
    physicalSize: 500,
    sizeUnit: 'miles',
    description: '',
    orbitedObjectName: 'Planet 1',
    distanceOrbited: 0.2,
    initialAngle: 0,
  },
  {
    id: 'secret-planet',
    name: 'Hidden World',
    type: 'planet',
    sizeClass: 'D',
    physicalSize: 2000,
    sizeUnit: 'miles',
    description: '',
    groupId: 'g-secret',
    orbitedObjectName: null,
    distanceOrbited: 10,
    initialAngle: 0,
  },
];

describe('sphereLayout', () => {
  it('computes shell scale for default and custom boundaries', () => {
    expect(getShellScale(null)).toBe(2.0);
    expect(
      getShellScale({ shellBoundaryType: 'custom', shellCustomScale: 1.5 } as CrystalSphere)
    ).toBe(1.5);
  });

  it('identifies primary bodies vs moons accurately', () => {
    const idx = buildObjectIndex(sampleObjects);
    expect(isPrimaryObject(sampleObjects[1], idx)).toBe(true); // Sun
    expect(isPrimaryObject(sampleObjects[2], idx)).toBe(true); // Planet 1 orbiting Sun at 0
    expect(isPrimaryObject(sampleObjects[3], idx)).toBe(false); // Moon 1 orbiting Planet 1
  });

  it('hides DM-only group children in PC mode and shows them in DM mode', () => {
    const idx = buildObjectIndex(sampleObjects);
    expect(isGroupHidden('g-secret', idx, 'PC')).toBe(true);
    expect(isGroupHidden('g-secret', idx, 'DM')).toBe(false);

    const pcVisible = getVisibleSystemObjects(sampleObjects, 'PC').map((o) => o.id);
    const dmVisible = getVisibleSystemObjects(sampleObjects, 'DM').map((o) => o.id);
    expect(pcVisible).not.toContain('secret-planet');
    expect(dmVisible).toContain('secret-planet');
  });

  it('computes shell radius and scroll bounds consistently', () => {
    const sphere = { shellBoundaryType: 'double' } as CrystalSphere;
    const shellAU = calculateShellRadiusAU(sphere, sampleObjects);
    expect(shellAU).toBeGreaterThan(20); // secret-planet at 10 AU * 2.0

    const bounds = calculateNavChartScrollBounds(100, { x: 500, y: 400 });
    expect(bounds.width).toBeCloseTo(100 * (2.184 + 1.375) - 10, 5);
    expect(bounds.height).toBeCloseTo((100 * 1.15 + 20) * 2, 5);
  });
});
