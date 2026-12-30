import { MapStyleContext, NavigationChartStyleConfig, ParchmentDecoration } from '../../../types/renderer';
import { ScrollBounds } from '../../utils/sphereLayout';
import { ChartAssetLoader } from './ChartAssetLoader';

/**
 * Draws the parchment paper body, rolled wooden rods, decorative ink/coffee/burn stains,
 * and wooden desk foreground layer.
 */
export class ParchmentBackgroundRenderer {
  public static drawBackground(
    context: MapStyleContext,
    bounds: ScrollBounds,
    config: NavigationChartStyleConfig,
    assets: ChartAssetLoader
  ): void {
    const { ctx, width, height } = context;
    ctx.clearRect(0, 0, width, height);

    if (
      !assets.isLoaded ||
      !assets.bgImage.complete ||
      assets.bgImage.naturalWidth === 0 ||
      !assets.woodDeskImage.complete ||
      assets.woodDeskImage.naturalWidth === 0
    ) {
      return;
    }

    const bgPattern = assets.getBgPattern(ctx);
    assets.getWoodPattern(ctx);

    ctx.save();

    if (!context.isExport) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
      ctx.shadowBlur = 30;
      ctx.shadowOffsetX = 10;
      ctx.shadowOffsetY = 15;
    }

    ctx.beginPath();
    if (context.isExport) {
      ctx.rect(bounds.x, bounds.y, bounds.width, bounds.height);
    } else {
      ctx.roundRect(bounds.x, bounds.y, bounds.width, bounds.height, 10);
    }

    ctx.fillStyle = bgPattern || config.backgroundColor;
    ctx.fill();
    ctx.shadowColor = 'transparent';

    if (!context.isExport) {
      const rodWidth = Math.max(30, bounds.width * 0.03);

      const leftRodGradient = ctx.createLinearGradient(bounds.x - rodWidth, 0, bounds.x, 0);
      leftRodGradient.addColorStop(0, '#2e1909');
      leftRodGradient.addColorStop(0.3, '#5c3314');
      leftRodGradient.addColorStop(0.7, '#784824');
      leftRodGradient.addColorStop(1, '#241205');

      ctx.fillStyle = leftRodGradient;
      ctx.beginPath();
      ctx.roundRect(bounds.x - rodWidth, bounds.y - 10, rodWidth, bounds.height + 20, 5);
      ctx.fill();

      const rightRodGradient = ctx.createLinearGradient(
        bounds.x + bounds.width,
        0,
        bounds.x + bounds.width + rodWidth,
        0
      );
      rightRodGradient.addColorStop(0, '#241205');
      rightRodGradient.addColorStop(0.3, '#784824');
      rightRodGradient.addColorStop(0.7, '#5c3314');
      rightRodGradient.addColorStop(1, '#2e1909');

      ctx.fillStyle = rightRodGradient;
      ctx.beginPath();
      ctx.roundRect(bounds.x + bounds.width, bounds.y - 10, rodWidth, bounds.height + 20, 5);
      ctx.fill();
    }

    ctx.restore();
  }

  public static drawDecorations(
    context: MapStyleContext,
    config: NavigationChartStyleConfig,
    assets: ChartAssetLoader
  ): void {
    const { ctx, activeZoom, project, decorations } = context;
    if (!assets.isLoaded || !decorations || !config.hasDecorations) return;

    ctx.save();
    ctx.globalCompositeOperation = 'multiply';

    decorations.forEach((dec: ParchmentDecoration) => {
      const proj = project(dec.x, dec.y);
      const img = assets.getDecorationImage(dec.type);

      if (img && img.complete && img.naturalWidth > 0) {
        ctx.save();
        ctx.translate(proj.x, proj.y);
        ctx.rotate(dec.rotation);
        const imgScale = dec.scale * (activeZoom / 100);
        ctx.scale(imgScale, imgScale);
        ctx.globalAlpha = dec.opacity;

        if (dec.type === 'burn') {
          ctx.globalCompositeOperation = 'multiply';
          ctx.drawImage(img, -img.width / 2, -img.height / 2);

          ctx.globalCompositeOperation = 'destination-out';
          ctx.beginPath();
          const holeGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, img.width * 0.25);
          holeGrad.addColorStop(0, 'rgba(0,0,0,1)');
          holeGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = holeGrad;
          ctx.arc(0, 0, img.width * 0.25, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.globalCompositeOperation = 'multiply';
          ctx.drawImage(img, -img.width / 2, -img.height / 2);
        }

        ctx.restore();
      }
    });

    ctx.restore();
  }

  public static drawForeground(
    context: MapStyleContext,
    assets: ChartAssetLoader
  ): void {
    const { ctx, width, height, isExport } = context;
    if (isExport || !assets.isLoaded || !assets.woodDeskImage.complete || assets.woodDeskImage.naturalWidth === 0) {
      return;
    }

    const woodPattern = assets.getWoodPattern(ctx);
    if (!woodPattern) return;

    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = woodPattern;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
