import { CelestialObject, CrystalSphere } from '../../types/astrolabe';
import { ScaleManager } from '../utils/ScaleManager';
import { getShellScale } from '../utils/sphereLayout';

export interface BookmarkLayoutItem {
  obj: CelestialObject;
  x: number;
  y: number;
  rBase: number;
  alpha: number;
  objSize: number;
  scaleFactor: number;
  groupSize: number;
  idx: number;
  actualSpacing: number;
}

export interface BookmarkLayoutResult {
  sizeMultiplier: number;
  centerX: number;
  centerY: number;
  shellDistance: number;
  canvasBoundary: number;
  scaleHeight: number;
  pixelsPerAU: number;
  getPixelRadius: (distance: number) => number;
  layoutItems: BookmarkLayoutItem[];
}

const MIN_PIXEL_GAP = 40;

export class BookmarkLayoutCalculator {
  public static calculate(params: {
    width: number;
    height: number;
    showShell: boolean;
    activeSphere: CrystalSphere | null;
    planetaryObjects: CelestialObject[];
    shellBasisDistance: number;
    absoluteMaxDistance: number;
    visibleMaxDistance: number;
  }): BookmarkLayoutResult {
    const {
      width,
      height,
      showShell,
      activeSphere,
      planetaryObjects,
      shellBasisDistance,
      absoluteMaxDistance,
      visibleMaxDistance,
    } = params;

    const sizeMultiplier = width / 300;
    const centerObj = planetaryObjects.find((obj) => (obj.distanceOrbited ?? 0) === 0);
    const centerObjSize = centerObj
      ? ScaleManager.getBookmarkVisualRadius(centerObj.sizeClass || 'D') * sizeMultiplier
      : 10 * sizeMultiplier;

    const bottomMargin = Math.max(35 * sizeMultiplier, centerObjSize + 30 * sizeMultiplier);
    const centerX = width / 2;
    const centerY = height - bottomMargin;
    const shellDistance = shellBasisDistance * getShellScale(activeSphere);
    const canvasBoundary = showShell
      ? Math.max(absoluteMaxDistance, shellDistance)
      : visibleMaxDistance;

    const topMargin = (showShell ? 15 : 45) * sizeMultiplier;
    const scaleHeight = height - topMargin - bottomMargin;

    const distanceToPixels = this.#computeCompressedScale(
      planetaryObjects,
      canvasBoundary,
      scaleHeight
    );

    const getPixelRadius = (distance: number): number => {
      const exact = distanceToPixels.get(distance);
      if (exact !== undefined) return exact;

      let lowerDist = 0;
      let lowerPx = 0;
      let upperDist = canvasBoundary;
      let upperPx = scaleHeight;

      for (const [d, px] of distanceToPixels.entries()) {
        if (d <= distance && d >= lowerDist) {
          lowerDist = d;
          lowerPx = px;
        }
        if (d >= distance && d <= upperDist) {
          upperDist = d;
          upperPx = px;
        }
      }

      if (upperDist === lowerDist) return lowerPx;
      const fraction = (distance - lowerDist) / (upperDist - lowerDist);
      return lowerPx + fraction * (upperPx - lowerPx);
    };

    const layoutItems = this.#computeGroupedItems(
      planetaryObjects,
      centerX,
      centerY,
      sizeMultiplier,
      getPixelRadius
    );

    const pixelsPerAU = canvasBoundary > 0 ? scaleHeight / canvasBoundary : 1;

    return {
      sizeMultiplier,
      centerX,
      centerY,
      shellDistance,
      canvasBoundary,
      scaleHeight,
      pixelsPerAU,
      getPixelRadius,
      layoutItems,
    };
  }

  static #computeCompressedScale(
    planetaryObjects: CelestialObject[],
    canvasBoundary: number,
    scaleHeight: number
  ): Map<number, number> {
    const plottedDistances: { dist: number; sizeClass: string; physicalSize: number }[] = [
      { dist: 0, sizeClass: 'A', physicalSize: 0 },
    ];

    for (const obj of planetaryObjects) {
      plottedDistances.push({
        dist: obj.distanceOrbited ?? 0,
        sizeClass: obj.sizeClass || 'D',
        physicalSize: obj.physicalSize || 0,
      });
    }

    const maxPlottedDist = Math.max(...plottedDistances.map((d) => d.dist));
    if (canvasBoundary > maxPlottedDist) {
      plottedDistances.push({ dist: canvasBoundary, sizeClass: 'A', physicalSize: 0 });
    }

    plottedDistances.sort((a, b) => a.dist - b.dist);

    let totalWeight = 0;
    const gaps: { weight: number; minPixels: number; pixels: number }[] = [];

    for (let i = 1; i < plottedDistances.length; i++) {
      const prev = plottedDistances[i - 1];
      const curr = plottedDistances[i];
      const gapAU = curr.dist - prev.dist;

      const weight = Math.pow(Math.max(0, gapAU), 0.4);
      totalWeight += weight;

      const prevIsJ = prev.sizeClass === 'J' && prev.physicalSize >= 1;
      const currIsJ = curr.sizeClass === 'J' && curr.physicalSize >= 1;
      const allowsOverlap = prevIsJ || currIsJ || gapAU < 0.005;

      gaps.push({ weight, minPixels: allowsOverlap ? 0 : MIN_PIXEL_GAP, pixels: 0 });
    }

    if (totalWeight > 0) {
      let totalRequiredPixels = 0;
      for (const g of gaps) {
        g.pixels = Math.max((g.weight / totalWeight) * scaleHeight, g.minPixels);
        totalRequiredPixels += g.pixels;
      }

      if (totalRequiredPixels > 0) {
        const ratio = scaleHeight / totalRequiredPixels;
        for (const g of gaps) {
          g.pixels *= ratio;
        }
      }
    }

    const distanceToPixels = new Map<number, number>();
    distanceToPixels.set(0, 0);

    let currentRadius = 0;
    for (let i = 1; i < plottedDistances.length; i++) {
      currentRadius += gaps[i - 1].pixels;
      distanceToPixels.set(plottedDistances[i].dist, currentRadius);
    }

    return distanceToPixels;
  }

  static #computeGroupedItems(
    planetaryObjects: CelestialObject[],
    centerX: number,
    centerY: number,
    sizeMultiplier: number,
    getPixelRadius: (distance: number) => number
  ): BookmarkLayoutItem[] {
    const groupedObjects = new Map<number, CelestialObject[]>();
    for (const obj of planetaryObjects) {
      const d = obj.distanceOrbited ?? 0;
      const list = groupedObjects.get(d) ?? [];
      list.push(obj);
      groupedObjects.set(d, list);
    }

    const layoutItems: BookmarkLayoutItem[] = [];
    groupedObjects.forEach((objects, distance) => {
      const rBase = getPixelRadius(distance);
      const groupSize = objects.length;

      objects.forEach((obj, idx) => {
        const scaleFactor = groupSize > 1 ? Math.max(0.6, 1 - (groupSize - 1) * 0.1) : 1;

        const baseVisualSize =
          ScaleManager.getBookmarkVisualRadius(obj.sizeClass || 'D') * sizeMultiplier * scaleFactor;
        const physicalRadiusAU = ScaleManager.getPhysicalRadiusAU(obj);
        const physicalPixelSize = getPixelRadius(physicalRadiusAU) * scaleFactor;
        const objSize = Math.max(baseVisualSize, physicalPixelSize);

        let alpha = -Math.PI / 2;
        let x = centerX;
        let y = centerY - rBase;
        let actualSpacing = 999;

        if (groupSize > 1) {
          if (rBase === 0) {
            const spread = 60 * sizeMultiplier * scaleFactor;
            const offset = (idx - (groupSize - 1) / 2) * spread;
            x = centerX + offset;
            y = centerY;
            actualSpacing = spread;
          } else {
            const j = idx - (groupSize - 1) / 2;
            const spacingPixels = 70 * sizeMultiplier * scaleFactor;
            let stepTheta = spacingPixels / rBase;
            const maxTotalArc = Math.PI * 0.8;
            if (stepTheta * (groupSize - 1) > maxTotalArc) {
              stepTheta = maxTotalArc / (groupSize - 1);
            }
            alpha = -Math.PI / 2 + j * stepTheta;
            x = centerX + rBase * Math.cos(alpha);
            y = centerY + rBase * Math.sin(alpha);
            actualSpacing = rBase * stepTheta;
          }
        }

        layoutItems.push({ obj, x, y, rBase, alpha, objSize, scaleFactor, groupSize, idx, actualSpacing });
      });
    });

    return layoutItems;
  }
}
