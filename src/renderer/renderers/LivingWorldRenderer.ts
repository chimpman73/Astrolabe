import { BaseRenderer } from './BaseRenderer';
import { RenderContext } from '../../types/renderer';
import {
  LivingWorldGeometry,
  LivingWorldGeometryGenerator,
} from './LivingWorldGeometryGenerator';

interface CachedBitmapSlot {
  canvas: HTMLCanvasElement;
  scale: number;
  branchLength: number;
  stroke: string;
}

interface LivingWorldCacheEntry {
  geometry: LivingWorldGeometry;
  navSlot?: CachedBitmapSlot;
  bookmarkSlot?: CachedBitmapSlot;
}

const MAX_GEOMETRY_CACHE_SIZE = 32;
const BITMAP_PADDING_PX = 10;
const MAX_OFFSCREEN_CANVAS_PX = 2048;

export class LivingWorldRenderer extends BaseRenderer {
  static #cache = new Map<string, LivingWorldCacheEntry>();

  #getOrCreateEntry(
    cacheKey: string,
    baseSeed: string,
    levels: number,
    density: number,
    bendFactor: number,
    hasLeaves: boolean
  ): LivingWorldCacheEntry {
    const existing = LivingWorldRenderer.#cache.get(cacheKey);
    if (existing) return existing;

    const geometry = LivingWorldGeometryGenerator.generate({
      baseSeed,
      levels,
      density,
      bendFactor,
      hasLeaves,
    });

    if (LivingWorldRenderer.#cache.size >= MAX_GEOMETRY_CACHE_SIZE) {
      const oldestKey = LivingWorldRenderer.#cache.keys().next().value;
      if (oldestKey !== undefined) {
        LivingWorldRenderer.#cache.delete(oldestKey);
      }
    }

    const entry: LivingWorldCacheEntry = { geometry };
    LivingWorldRenderer.#cache.set(cacheKey, entry);
    return entry;
  }

  #rasterizeBitmap(
    geometry: LivingWorldGeometry,
    branchLengthPixels: number,
    scale: number,
    size: number,
    bodyStroke: string,
    hasLeaves: boolean
  ): CachedBitmapSlot {
    const idealCanvasSize = Math.ceil((branchLengthPixels + BITMAP_PADDING_PX) * 2);
    const canvasSize = Math.min(idealCanvasSize, MAX_OFFSCREEN_CANVAS_PX);

    const canvas = document.createElement('canvas');
    canvas.width = canvasSize;
    canvas.height = canvasSize;
    const offCtx = canvas.getContext('2d')!;

    const hwScale = canvasSize / idealCanvasSize;
    const drawingScale = scale * hwScale;

    offCtx.translate(canvasSize / 2, canvasSize / 2);
    offCtx.scale(drawingScale, drawingScale);

    const sizeScale = Math.max(1, Math.min(3, Math.pow(size / 12, 0.5)));
    for (const [thicknessStr, path] of Object.entries(geometry.branches)) {
      const visualThickness = parseFloat(thicknessStr) * 0.5;
      offCtx.lineWidth = (visualThickness * sizeScale) / drawingScale;
      offCtx.strokeStyle = bodyStroke;
      offCtx.stroke(path);
    }

    if (hasLeaves) {
      offCtx.fillStyle = '#2ea84b';
      offCtx.beginPath();
      for (const leaf of geometry.leavesData) {
        const targetPixelSize = 2 + leaf.rand * 0.5;
        const leafRadiusScaled = targetPixelSize / drawingScale;
        offCtx.moveTo(leaf.x + leafRadiusScaled, leaf.y);
        offCtx.arc(leaf.x, leaf.y, leafRadiusScaled, 0, 2 * Math.PI);
      }
      offCtx.fill();
    }

    return {
      canvas,
      scale,
      branchLength: branchLengthPixels,
      stroke: bodyStroke,
    };
  }

  public draw(context: RenderContext): void {
    const { ctx, x, y, obj, size, bodyStroke } = context;
    const levels = obj.branchLevels ?? 2;
    const density = obj.branchDensity ?? 3;
    const bendFactor = obj.branchBend ?? 0.5;
    const hasLeaves = obj.hasLeaves !== false;

    const branchLengthPixels = size;
    const baseSeed = obj.name + (obj.orbitedObjectName || '');
    const cacheKey = `${baseSeed}_${levels}_${density}_${bendFactor}_${hasLeaves}`;

    const entry = this.#getOrCreateEntry(
      cacheKey,
      baseSeed,
      levels,
      density,
      bendFactor,
      hasLeaves
    );

    if (!entry.geometry.maxRadius || entry.geometry.maxRadius <= 0) {
      return;
    }

    const scale = branchLengthPixels / entry.geometry.maxRadius;
    const isBookmark = context.isBookmarkView === true;
    let slot = isBookmark ? entry.bookmarkSlot : entry.navSlot;

    const needsNewBitmap =
      !slot ||
      slot.stroke !== bodyStroke ||
      scale > slot.scale * 1.5 ||
      scale < slot.scale * 0.5;

    if (needsNewBitmap) {
      slot = this.#rasterizeBitmap(
        entry.geometry,
        branchLengthPixels,
        scale,
        size,
        bodyStroke,
        hasLeaves
      );
      if (isBookmark) entry.bookmarkSlot = slot;
      else entry.navSlot = slot;
    }

    const bmpScale = scale / slot!.scale;
    const idealOriginalCanvasSize = Math.ceil((slot!.branchLength + BITMAP_PADDING_PX) * 2);
    const drawSize = idealOriginalCanvasSize * bmpScale;

    ctx.drawImage(slot!.canvas, x - drawSize / 2, y - drawSize / 2, drawSize, drawSize);
  }
}
