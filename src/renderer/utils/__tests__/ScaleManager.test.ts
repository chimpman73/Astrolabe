import { describe, it, expect } from 'vitest';
import { ScaleManager } from '../ScaleManager';
import { SizeClass } from '../../../types/astrolabe';

describe('ScaleManager', () => {
  it('round-trips AU and miles accurately', () => {
    expect(ScaleManager.milesToAu(ScaleManager.AU_IN_MILES)).toBeCloseTo(1, 10);
    expect(ScaleManager.auToMiles(2)).toBe(ScaleManager.AU_IN_MILES * 2);
  });

  it('validates size class boundaries', () => {
    expect(ScaleManager.isValidSize('A', 5, 'miles')).toBe(true);
    expect(ScaleManager.isValidSize('A', 10, 'miles')).toBe(false);
    expect(ScaleManager.isValidSize('D', 1000, 'miles')).toBe(true);
    expect(ScaleManager.isValidSize('D', 4000, 'miles')).toBe(false);
    expect(ScaleManager.isValidSize('J', 1, 'AU')).toBe(true);
  });

  it('returns monotonically increasing bookmark visual radii from A to J', () => {
    const classes: SizeClass[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
    const radii = classes.map((c) => ScaleManager.getBookmarkVisualRadius(c));
    for (let i = 1; i < radii.length; i++) {
      expect(radii[i]).toBeGreaterThan(radii[i - 1]);
    }
  });
});
