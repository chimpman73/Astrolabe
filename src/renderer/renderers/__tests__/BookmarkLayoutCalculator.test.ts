import { describe, it, expect } from 'vitest';
import { BookmarkLayoutCalculator } from '../BookmarkLayoutCalculator';
import { CelestialObject, CrystalSphere } from '../../../types/astrolabe';

const mockSphere: CrystalSphere = {
  version: 2,
  sphereName: 'TestSphere',
  currentSystemDate: 0,
  shellBoundaryType: 'double',
};

const makeBody = (id: string, name: string, distanceOrbited: number): CelestialObject => ({
  id,
  name,
  type: distanceOrbited === 0 ? 'star' : 'planet',
  description: '',
  distanceOrbited,
  initialAngle: 0,
  sizeClass: 'D',
  physicalSize: 2000,
  sizeUnit: 'miles',
});

describe('BookmarkLayoutCalculator', () => {
  it('computes monotonically increasing pixel radii for ordered orbits', () => {
    const objects = [
      makeBody('1', 'Sol', 0),
      makeBody('2', 'Inner', 0.5),
      makeBody('3', 'Outer', 2.0),
    ];

    const layout = BookmarkLayoutCalculator.calculate({
      width: 300,
      height: 900,
      showShell: true,
      activeSphere: mockSphere,
      planetaryObjects: objects,
      shellBasisDistance: 2.0,
      absoluteMaxDistance: 2.0,
      visibleMaxDistance: 2.0,
    });

    expect(layout.getPixelRadius(0)).toBe(0);
    expect(layout.getPixelRadius(0.5)).toBeGreaterThan(0);
    expect(layout.getPixelRadius(2.0)).toBeGreaterThan(layout.getPixelRadius(0.5));
    expect(layout.layoutItems).toHaveLength(3);
  });

  it('fans out co-orbital objects symmetrically on the same orbital arc', () => {
    const objects = [
      makeBody('1', 'Sol', 0),
      makeBody('2', 'TwinA', 1.0),
      makeBody('3', 'TwinB', 1.0),
    ];

    const layout = BookmarkLayoutCalculator.calculate({
      width: 300,
      height: 900,
      showShell: false,
      activeSphere: mockSphere,
      planetaryObjects: objects,
      shellBasisDistance: 1.0,
      absoluteMaxDistance: 1.0,
      visibleMaxDistance: 1.0,
    });

    const twins = layout.layoutItems.filter((item) => item.obj.distanceOrbited === 1.0);
    expect(twins).toHaveLength(2);
    expect(twins[0].x).toBeLessThan(layout.centerX);
    expect(twins[1].x).toBeGreaterThan(layout.centerX);
    expect(twins[0].scaleFactor).toBeLessThan(1);
  });
});
