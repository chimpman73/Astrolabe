import { describe, it, expect } from 'vitest';
import {
  calculateOrbitalPeriod,
  calculateAngle,
  calculateSystemPositions,
} from '../orbitMath';
import { CrystalSphere } from '../../../types/astrolabe';

describe('orbitMath', () => {
  it('computes Keplerian orbital period for 1 AU as 365 days', () => {
    expect(calculateOrbitalPeriod(1, 0)).toBe(365);
  });

  it('respects explicit orbitalPeriodDays override', () => {
    expect(calculateOrbitalPeriod(1, 100)).toBe(100);
  });

  it('keeps stationary objects fixed at initialAngle', () => {
    expect(calculateAngle(45, 365, 180, true, 'prograde')).toBe(45);
  });

  it('resolves nested subOrbiters via parentMap even without legacy orbitedObjectName', () => {
    const sphere: Pick<CrystalSphere, 'celestialBodies' | 'phenomena' | 'constellations' | 'mapOverlays'> = {
      celestialBodies: [
        {
          id: 'planet-1',
          name: 'Toril',
          type: 'planet',
          sizeClass: 'E',
          physicalSize: 8000,
          sizeUnit: 'miles',
          description: '',
          orbitedObjectName: null,
          distanceOrbited: 10,
          initialAngle: 0,
          orbitalPeriodDays: 365,
          subOrbiters: [
            {
              id: 'moon-1',
              name: 'Selune',
              type: 'moon',
              sizeClass: 'C',
              physicalSize: 500,
              sizeUnit: 'miles',
              description: '',
              orbitedObjectName: null,
              distanceOrbited: 2,
              initialAngle: 0,
              orbitalPeriodDays: 30,
            },
          ],
        },
      ],
      phenomena: [],
      constellations: [],
      mapOverlays: [],
    };

    const positions = calculateSystemPositions(sphere, 0);
    expect(positions['planet-1'].x).toBeCloseTo(10, 5);
    expect(positions['planet-1'].y).toBeCloseTo(0, 5);
    // Moon at angle 0, distance 2 from planet at (10, 0) => (12, 0)
    expect(positions['moon-1'].x).toBeCloseTo(12, 5);
    expect(positions['moon-1'].y).toBeCloseTo(0, 5);
  });

  it('does not stack-overflow on cyclic orbitedObjectName references', () => {
    const sphere: Pick<CrystalSphere, 'celestialBodies' | 'phenomena' | 'constellations' | 'mapOverlays'> = {
      celestialBodies: [
        {
          id: 'a',
          name: 'BodyA',
          type: 'planet',
          sizeClass: 'D',
          physicalSize: 1000,
          sizeUnit: 'miles',
          description: '',
          orbitedObjectName: 'BodyB',
          distanceOrbited: 5,
          initialAngle: 0,
        },
        {
          id: 'b',
          name: 'BodyB',
          type: 'planet',
          sizeClass: 'D',
          physicalSize: 1000,
          sizeUnit: 'miles',
          description: '',
          orbitedObjectName: 'BodyA',
          distanceOrbited: 5,
          initialAngle: 90,
        },
      ],
      phenomena: [],
      constellations: [],
      mapOverlays: [],
    };

    const positions = calculateSystemPositions(sphere, 0);
    expect(positions['a']).toBeDefined();
    expect(positions['b']).toBeDefined();
    expect(Number.isFinite(positions['a'].x)).toBe(true);
    expect(Number.isFinite(positions['b'].y)).toBe(true);
  });
});
