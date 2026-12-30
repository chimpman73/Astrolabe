import { ConstellationData, SkeletonData } from '../../types/astrolabe';
import { OutlineStrategy } from './constellation/OutlineStrategy';
import { InternalGeometricStrategy } from './constellation/InternalGeometricStrategy';
import { extractTriangles } from './constellation/extractTriangles';

const MAX_GRAPH_CACHE_ENTRIES = 64;

class ShapeManager {
  #shapeList: string[] = [];
  #pathCache: Map<string, Path2D> = new Map();
  #stringCache: Map<string, string> = new Map();
  #graphCache: Map<string, ConstellationData> = new Map();
  #skeletonCache: Map<string, SkeletonData> = new Map();
  #boundsCache: Map<string, { x: number; y: number; w: number; h: number }> = new Map();
  #outlineStrategy = new OutlineStrategy();
  #internalStrategy = new InternalGeometricStrategy();
  #initialized = false;

  public async init(): Promise<void> {
    if (this.#initialized) return;
    if (!window.astrolabeAPI) return;
    try {
      const response = await window.astrolabeAPI.listShapesDirectory();
      if (!response || !response.success) {
        throw new Error(response?.error || 'Failed to list shapes directory');
      }
      if (response.data) {
        this.#shapeList = response.data;
        await Promise.all(this.#shapeList.map((shape) => this.#loadAndCacheShape(shape)));
      }
      this.#initialized = true;
    } catch (e: unknown) {
      console.error('Failed to initialize ShapeManager', e);
      throw e;
    }
  }

  public async reload(): Promise<void> {
    this.#initialized = false;
    this.#shapeList = [];
    this.#pathCache.clear();
    this.#stringCache.clear();
    this.#graphCache.clear();
    this.#skeletonCache.clear();
    this.#boundsCache.clear();
    await this.init();
  }

  public getAvailableShapes(): string[] {
    return this.#shapeList;
  }

  public getCachedPath(shapeName: string): Path2D | null {
    if (!shapeName) return null;
    return this.#pathCache.get(shapeName) || null;
  }

  public getCachedPathData(shapeName: string): string | null {
    if (!shapeName) return null;
    return this.#stringCache.get(shapeName) || null;
  }

  public getCachedSkeleton(shapeName: string): SkeletonData | null {
    if (!shapeName) return null;
    return this.#skeletonCache.get(shapeName) || null;
  }

  public getCachedBounds(shapeName: string): { x: number; y: number; w: number; h: number } | null {
    if (!shapeName) return null;
    if (this.#boundsCache.has(shapeName)) {
      return this.#boundsCache.get(shapeName)!;
    }

    const pathData = this.#stringCache.get(shapeName);
    if (pathData) {
      const svgNamespace = 'http://www.w3.org/2000/svg';
      const svgElement = document.createElementNS(svgNamespace, 'svg');
      const pathElement = document.createElementNS(svgNamespace, 'path');
      pathElement.setAttribute('d', pathData);
      svgElement.appendChild(pathElement);
      svgElement.style.position = 'absolute';
      svgElement.style.visibility = 'hidden';
      svgElement.style.width = '0px';
      svgElement.style.height = '0px';
      document.body.appendChild(svgElement);
      try {
        const bbox = pathElement.getBBox();
        const bounds = { x: bbox.x, y: bbox.y, w: bbox.width, h: bbox.height };
        this.#boundsCache.set(shapeName, bounds);
        return bounds;
      } catch (e: unknown) {
        console.warn('Failed to get BBox for', shapeName, e);
      } finally {
        document.body.removeChild(svgElement);
      }
    }
    return null;
  }

  public getConstellationData(
    shapeName: string,
    style: 'outline' | 'internal',
    detailLevel: number,
    seed: string
  ): ConstellationData | null {
    if (!shapeName) return null;
    const cacheKey = `${shapeName}_${style}_${detailLevel}_${seed}`;
    if (this.#graphCache.has(cacheKey)) return this.#graphCache.get(cacheKey)!;

    const pathData = this.#stringCache.get(shapeName);
    const path2d = this.#pathCache.get(shapeName);
    if (!pathData || !path2d) return null;

    try {
      let data: ConstellationData | null = null;
      if (style === 'internal') {
        const skeletons = this.#skeletonCache.get(shapeName);
        if (skeletons) {
          const availableLods = Object.keys(skeletons).map(Number).sort((a, b) => a - b);
          let bestLod = availableLods[0];
          for (const lod of availableLods) {
            if (detailLevel >= lod) bestLod = lod;
          }
          data = skeletons[bestLod];
        } else {
          data = this.#internalStrategy.generate(pathData, path2d, detailLevel, seed);
        }
      } else {
        data = this.#outlineStrategy.generate(pathData, path2d, detailLevel, seed);
      }

      if (data) {
        if (!data.triangles) {
          data.triangles = extractTriangles(data);
        }
        if (this.#graphCache.size >= MAX_GRAPH_CACHE_ENTRIES) {
          const oldestKey = this.#graphCache.keys().next().value;
          if (oldestKey !== undefined) {
            this.#graphCache.delete(oldestKey);
          }
        }
        this.#graphCache.set(cacheKey, data);
        return data;
      }
      return null;
    } catch (e: unknown) {
      console.error(`Failed to generate constellation data for shape: ${shapeName}`, e);
      return null;
    }
  }

  async #loadAndCacheShape(shapeName: string): Promise<Path2D | null> {
    if (this.#pathCache.has(shapeName)) return this.#pathCache.get(shapeName)!;

    try {
      const response = await window.astrolabeAPI?.loadShape(shapeName);
      if (response?.success && response.data) {
        const svgContent = response.data;
        const match = svgContent.match(/<path[^>]*d="([^"]+)"/i);
        if (match && match[1]) {
          const pathData = match[1];
          this.#stringCache.set(shapeName, pathData);

          try {
            if (window.astrolabeAPI?.loadShapeSkeleton) {
              const skelResponse = await window.astrolabeAPI.loadShapeSkeleton(shapeName);
              if (skelResponse && skelResponse.success && skelResponse.data) {
                this.#skeletonCache.set(shapeName, skelResponse.data);
              }
            }
          } catch {
            // Silently ignore if a shape doesn't have a skeleton file
          }

          const path2d = new Path2D(pathData);
          this.#pathCache.set(shapeName, path2d);
          return path2d;
        }
      }
    } catch (e: unknown) {
      console.error(`Failed to load shape: ${shapeName}`, e);
    }
    return null;
  }
}

export const shapeManager = new ShapeManager();
