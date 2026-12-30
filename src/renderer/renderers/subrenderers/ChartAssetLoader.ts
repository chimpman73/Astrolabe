import { NavigationChartStyleConfig } from '../../../types/renderer';

/**
 * Manages asynchronous image loading, offscreen tinted icon generation,
 * and CanvasPattern caching for NavigationChartRenderer.
 */
export class ChartAssetLoader {
  #config: NavigationChartStyleConfig;
  #bgPattern: CanvasPattern | null = null;
  #woodPattern: CanvasPattern | null = null;
  #bgImage = new Image();
  #woodDeskImage = new Image();
  #stainInk = new Image();
  #stainCoffee = new Image();
  #stainBurn = new Image();
  #svgIcons: Record<string, HTMLImageElement> = {};
  #tintedSvgIcons: Record<string, HTMLCanvasElement> = {};
  #imagesLoaded = false;
  #loadCount = 0;
  #totalImages = 0;
  #onReady?: () => void;

  constructor(config: NavigationChartStyleConfig, onReady?: () => void) {
    this.#config = config;
    this.#onReady = onReady;

    const onLoad = () => {
      this.#loadCount++;
      if (this.#loadCount >= this.#totalImages) {
        this.#imagesLoaded = true;
        this.#prepareTintedIcons();
        this.#onReady?.();
      }
    };

    const imagesToLoad: { img: HTMLImageElement; src: string }[] = [];

    if (config.backgroundImageUrl) {
      imagesToLoad.push({ img: this.#bgImage, src: config.backgroundImageUrl });
    }
    if (config.foregroundImageUrl) {
      imagesToLoad.push({ img: this.#woodDeskImage, src: config.foregroundImageUrl });
    }
    if (config.assets.decorations) {
      imagesToLoad.push({ img: this.#stainInk, src: config.assets.decorations.ink });
      imagesToLoad.push({ img: this.#stainCoffee, src: config.assets.decorations.coffee });
      imagesToLoad.push({ img: this.#stainBurn, src: config.assets.decorations.burn });
    }

    const svgSources: Record<string, string> = {
      ...config.assets.elements,
      ...config.assets.objects,
    };

    for (const [key, src] of Object.entries(svgSources)) {
      const img = new Image();
      this.#svgIcons[key] = img;
      imagesToLoad.push({ img, src });
    }

    this.#totalImages = imagesToLoad.length;

    if (this.#totalImages === 0) {
      this.#imagesLoaded = true;
    } else {
      imagesToLoad.forEach(({ img, src }) => {
        img.onload = onLoad;
        img.onerror = onLoad;
        img.src = src;
      });
    }
  }

  get isLoaded(): boolean {
    return this.#imagesLoaded;
  }

  get bgImage(): HTMLImageElement {
    return this.#bgImage;
  }

  get woodDeskImage(): HTMLImageElement {
    return this.#woodDeskImage;
  }

  getDecorationImage(type: 'ink' | 'coffee' | 'burn'): HTMLImageElement {
    if (type === 'ink') return this.#stainInk;
    if (type === 'coffee') return this.#stainCoffee;
    return this.#stainBurn;
  }

  getBgPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
    if (!this.#bgPattern && this.#config.backgroundImageUrl && this.#bgImage.complete && this.#bgImage.naturalWidth > 0) {
      this.#bgPattern = ctx.createPattern(this.#bgImage, 'repeat');
    }
    return this.#bgPattern;
  }

  getWoodPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
    if (!this.#woodPattern && this.#config.foregroundImageUrl && this.#woodDeskImage.complete && this.#woodDeskImage.naturalWidth > 0) {
      this.#woodPattern = ctx.createPattern(this.#woodDeskImage, 'repeat');
    }
    return this.#woodPattern;
  }

  getIcon(key: string): HTMLImageElement | HTMLCanvasElement | null {
    if (this.#config.directoryIconColor && this.#tintedSvgIcons[key]) {
      return this.#tintedSvgIcons[key];
    }
    return this.#svgIcons[key] ?? null;
  }

  #prepareTintedIcons(): void {
    if (!this.#config.directoryIconColor) return;

    for (const [key, img] of Object.entries(this.#svgIcons)) {
      if (!img.complete || img.naturalWidth === 0) continue;

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      ctx.drawImage(img, 0, 0);
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = this.#config.directoryIconColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      this.#tintedSvgIcons[key] = canvas;
    }
  }
}
