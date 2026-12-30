import { BookmarkRenderContext, BookmarkStyleConfig, IBookmarkRenderer } from '../../types/renderer';
import { drawSolidBody, getBodyColors } from '../utils/canvasRenderer';
import { BookmarkLayoutCalculator, BookmarkLayoutResult } from './BookmarkLayoutCalculator';

export class SimpleVertBookmarkRenderer implements IBookmarkRenderer {
  #config: BookmarkStyleConfig;

  constructor(config: BookmarkStyleConfig) {
    this.#config = config;
  }

  public render(context: BookmarkRenderContext): void {
    const {
      ctx,
      width,
      height,
      showShell,
      showDistance,
      activeSphere,
      planetaryObjects,
      shellBasisDistance,
      absoluteMaxDistance,
      visibleMaxDistance,
    } = context;

    ctx.fillStyle = this.#config.backgroundColor;
    ctx.fillRect(0, 0, width, height);

    const layout = BookmarkLayoutCalculator.calculate({
      width,
      height,
      showShell,
      activeSphere,
      planetaryObjects,
      shellBasisDistance,
      absoluteMaxDistance,
      visibleMaxDistance,
    });

    this.#drawOrbits(ctx, planetaryObjects, layout);
    if (showShell) {
      this.#drawShell(ctx, layout);
    }
    this.#drawTitle(ctx, width, showShell, activeSphere?.sphereName, layout.sizeMultiplier);
    this.#drawBodies(ctx, width, layout);
    this.#drawLabels(ctx, width, showDistance, layout);
    this.#drawBorders(ctx, width, height, layout.sizeMultiplier);
  }

  #drawOrbits(
    ctx: CanvasRenderingContext2D,
    planetaryObjects: BookmarkRenderContext['planetaryObjects'],
    layout: BookmarkLayoutResult
  ): void {
    ctx.lineWidth = 1 * layout.sizeMultiplier;
    for (const obj of planetaryObjects) {
      const r = layout.getPixelRadius(obj.distanceOrbited ?? 0);
      ctx.beginPath();
      ctx.arc(layout.centerX, layout.centerY, r, Math.PI, 2 * Math.PI);
      ctx.strokeStyle = this.#config.mutedColor;
      ctx.setLineDash([4 * layout.sizeMultiplier, 4 * layout.sizeMultiplier]);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  #drawShell(ctx: CanvasRenderingContext2D, layout: BookmarkLayoutResult): void {
    const shellR = layout.getPixelRadius(layout.shellDistance);
    const outerR = Math.max(0, shellR - 2 * layout.sizeMultiplier);
    const innerR = Math.max(0, shellR - 8 * layout.sizeMultiplier);

    if (outerR > 0) {
      ctx.beginPath();
      ctx.arc(layout.centerX, layout.centerY, outerR, Math.PI, 2 * Math.PI);
      ctx.strokeStyle = this.#config.strokeColor;
      ctx.lineWidth = 3 * layout.sizeMultiplier;
      ctx.stroke();
    }

    if (innerR > 0) {
      ctx.beginPath();
      ctx.arc(layout.centerX, layout.centerY, innerR, Math.PI, 2 * Math.PI);
      ctx.lineWidth = 1 * layout.sizeMultiplier;
      ctx.stroke();
    }
  }

  #drawTitle(
    ctx: CanvasRenderingContext2D,
    width: number,
    showShell: boolean,
    sphereName: string | undefined,
    sizeMultiplier: number
  ): void {
    ctx.font = `bold ${Math.max(10, width * 0.035) * 1.5}px 'Elan', 'Cinzel', serif`;
    ctx.fillStyle = this.#config.strokeColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(
      showShell
        ? (sphereName || 'CRYSTAL SHELL').toUpperCase() + ' SHELL'
        : (sphereName || 'UNTITLED SYSTEM').toUpperCase(),
      width / 2,
      (showShell ? 32 : 12) * sizeMultiplier
    );
  }

  #drawBodies(ctx: CanvasRenderingContext2D, width: number, layout: BookmarkLayoutResult): void {
    const { isDarkTheme, backgroundColor, strokeColor } = this.#config;

    for (const item of layout.layoutItems) {
      const { obj, x, y, rBase, alpha, objSize, scaleFactor, groupSize } = item;
      const { bodyFill, bodyStroke } = getBodyColors(
        obj,
        !isDarkTheme,
        backgroundColor,
        strokeColor,
        '#e2b34a'
      );

      let renderObj = obj;
      let cloudArcScale: number | undefined;
      if (obj.type === 'cloud' && groupSize > 1) {
        cloudArcScale = Math.max(0.4, 1 / groupSize);
        renderObj = {
          ...obj,
          arcDegrees: (obj.arcDegrees ?? 30) * cloudArcScale,
        };
      }

      const orbitAngleDeg = alpha * (180 / Math.PI);

      drawSolidBody({
        ctx,
        x,
        y,
        obj: renderObj,
        size: objSize,
        bodyFill,
        bodyStroke,
        drawEquatorialDetail: false,
        zoom: layout.pixelsPerAU * scaleFactor,
        isBookmarkView: true,
        parentX: layout.centerX,
        parentY: layout.centerY,
        orbitRadius: rBase,
        orbitAngle: orbitAngleDeg,
        bookmarkWidth: width,
        bookmarkR: rBase,
        bookmarkCenterY: layout.centerY,
        cloudArcScale,
      });
    }
  }

  #drawLabels(
    ctx: CanvasRenderingContext2D,
    width: number,
    showDistance: boolean,
    layout: BookmarkLayoutResult
  ): void {
    const { sizeMultiplier } = layout;

    for (const item of layout.layoutItems) {
      const { obj, x, y, objSize, groupSize, idx, actualSpacing } = item;
      const isOverlapping = groupSize > 1 && actualSpacing < 85 * sizeMultiplier;
      const staggerOffset = isOverlapping && idx % 2 === 1 ? 14 * sizeMultiplier : 0;

      ctx.font = `normal ${Math.max(10, width * 0.035) * 1.5}px 'ITC Eras-Bold', 'Eras Bold ITC', sans-serif`;
      ctx.fillStyle = this.#config.strokeColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(obj.name, x, y - objSize - 4 * sizeMultiplier - staggerOffset);

      if (showDistance) {
        ctx.font = `italic ${Math.max(8, width * 0.028) * 1.5}px 'ITC Eras-Bold', 'Eras Bold ITC', sans-serif`;
        ctx.fillStyle = this.#config.mutedColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const distText = `${(obj.distanceOrbited ?? 0).toFixed(2)} AU`;
        ctx.fillText(distText, x, y + objSize + 4 * sizeMultiplier + staggerOffset);
      }
    }
  }

  #drawBorders(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    sizeMultiplier: number
  ): void {
    ctx.strokeStyle = this.#config.strokeColor;
    ctx.lineWidth = 4 * sizeMultiplier;
    ctx.strokeRect(
      2 * sizeMultiplier,
      2 * sizeMultiplier,
      width - 4 * sizeMultiplier,
      height - 4 * sizeMultiplier
    );
    ctx.lineWidth = 1 * sizeMultiplier;
    ctx.strokeRect(
      6 * sizeMultiplier,
      6 * sizeMultiplier,
      width - 12 * sizeMultiplier,
      height - 12 * sizeMultiplier
    );
  }
}
