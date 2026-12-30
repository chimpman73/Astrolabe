import { AiProvider, SkeletonAlgorithm, SkeletonData } from '../../types/astrolabe';
import { shapeManager } from '../utils/ShapeManager';

export type { AiProvider, SkeletonAlgorithm, SkeletonData };

export const customShapeService = {
  getSavedApiKey(provider: AiProvider): string {
    return localStorage.getItem(`astrolabe_api_key_${provider}`) || '';
  },

  persistApiKey(provider: AiProvider, apiKey: string, save: boolean): void {
    const key = `astrolabe_api_key_${provider}`;
    if (save) {
      localStorage.setItem(key, apiKey);
    } else {
      localStorage.removeItem(key);
    }
  },

  async selectImageFile() {
    if (!window.astrolabeAPI?.selectImageFile) {
      throw new Error('Select Image API not configured.');
    }
    return window.astrolabeAPI.selectImageFile();
  },

  async generateImageFromPrompt(prompt: string, provider: AiProvider, apiKey: string) {
    if (!window.astrolabeAPI?.generateImageFromPrompt) {
      throw new Error('Image generation API not available.');
    }
    return window.astrolabeAPI.generateImageFromPrompt({
      prompt: `${prompt}, solid black silhouette vector style, plain white background`,
      provider,
      apiKey,
    });
  },

  async traceAndSkeletonize(
    imageBase64: string,
    traceParams: { turdsize: number; alphamax: number; algorithm: SkeletonAlgorithm }
  ) {
    if (!window.astrolabeAPI?.traceAndSkeletonize) {
      throw new Error('Backend trace API is not configured.');
    }
    return window.astrolabeAPI.traceAndSkeletonize({ imageBase64, traceParams });
  },

  async saveCustomShape(shapeName: string, svgContent: string, skeletonData: SkeletonData) {
    if (!window.astrolabeAPI?.saveCustomShape) {
      throw new Error('Save Custom Shape API is not configured.');
    }
    const cleanName = shapeName.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const res = await window.astrolabeAPI.saveCustomShape({
      shapeName: cleanName,
      svgContent,
      skeletonData,
    });
    if (res.success) {
      await shapeManager.reload();
    }
    return { res, cleanName };
  },

  async loadShapeForEditing(name: string): Promise<{ svgContent: string; skeletonData: SkeletonData } | null> {
    const cachedPathData = shapeManager.getCachedPathData(name);
    const cachedSkeleton = shapeManager.getCachedSkeleton(name);
    if (cachedPathData && cachedSkeleton) {
      return {
        svgContent: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="${cachedPathData}" fill="white" /></svg>`,
        skeletonData: cachedSkeleton,
      };
    }

    if (!window.astrolabeAPI?.loadShape || !window.astrolabeAPI?.loadShapeSkeleton) {
      throw new Error('Load shape APIs not available.');
    }

    const [shapeRes, skelRes] = await Promise.all([
      window.astrolabeAPI.loadShape(name),
      window.astrolabeAPI.loadShapeSkeleton(name),
    ]);

    if (shapeRes.success && shapeRes.data && skelRes.success && skelRes.data) {
      return { svgContent: shapeRes.data, skeletonData: skelRes.data };
    }
    return null;
  },

  async deleteCustomShape(name: string) {
    if (!window.astrolabeAPI?.deleteCustomShape) {
      throw new Error('Delete Shape API not configured.');
    }
    const res = await window.astrolabeAPI.deleteCustomShape(name);
    if (res.success) {
      await shapeManager.reload();
    }
    return res;
  },
};
