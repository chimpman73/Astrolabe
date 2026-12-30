import { MapStyleContext, INavigationChartRenderer, NavigationChartStyleConfig } from '../../types/renderer';
import { CelestialObject, CrystalSphere } from '../../types/astrolabe';
import { drawSolidBody, drawStationaryIndicator, getBodyColors } from '../utils/canvasRenderer';
import { ScaleManager } from '../utils/ScaleManager';
import { calculateShellRadiusAU, calculateNavChartScrollBounds, ScrollBounds } from '../utils/sphereLayout';
import { NoteRenderer } from './subrenderers/NoteRenderer';
import { LegendRenderer } from './subrenderers/LegendRenderer';
import { SystemDirectoryRenderer } from './subrenderers/SystemDirectoryRenderer';
import { ChartAssetLoader } from './subrenderers/ChartAssetLoader';
import { ParchmentBackgroundRenderer } from './subrenderers/ParchmentBackgroundRenderer';

const SCALABLE_BODY_TYPES = new Set(['planet', 'moon', 'asteroid', 'star']);

export class NavigationChartRenderer implements INavigationChartRenderer {
  #config: NavigationChartStyleConfig;
  #assets: ChartAssetLoader;

  constructor(config: NavigationChartStyleConfig, forceRedraw?: () => void) {
    this.#config = config;
    this.#assets = new ChartAssetLoader(config, forceRedraw);
  }

  #getScrollBounds(context: MapStyleContext): ScrollBounds {
    const shellRadiusPx =
      calculateShellRadiusAU(context.activeSphere, context.objects, context.isPrimary) *
      context.activeZoom;
    const centerProj = context.project(0, 0);
    return calculateNavChartScrollBounds(shellRadiusPx, centerProj);
  }

  #computeMaxVisibleReachAU(activeVisibleObjects: CelestialObject[]): number {
    let maxDist = 0.1;
    for (const o of activeVisibleObjects) {
      if (o.type === 'note' || o.type === 'legend' || o.type === 'constellation') continue;
      const reach = ScaleManager.getPhysicalReachAU(o);
      if (reach > maxDist) maxDist = reach;
    }
    return maxDist;
  }

  #computeBodyRenderSize(
    obj: CelestialObject,
    maxDistAU: number,
    activeZoom: number,
    activeSphere: CrystalSphere | null,
    exportScale: number
  ): number {
    if (obj.type === 'constellation') {
      return maxDistAU * activeZoom;
    }
    const baseRenderSize = ScaleManager.getNavChartVisualRadius(
      obj.sizeClass || 'D',
      obj.physicalSize || 1000,
      obj.sizeUnit || 'miles',
      activeZoom
    );
    const sizeOffset = SCALABLE_BODY_TYPES.has(obj.type)
      ? (activeSphere?.navChartPlanetSizeOffset ?? 0) * exportScale
      : 0;
    return Math.max(1, baseRenderSize + sizeOffset);
  }

  drawBackground(context: MapStyleContext, bounds?: ScrollBounds): void {
    ParchmentBackgroundRenderer.drawBackground(
      context,
      bounds ?? this.#getScrollBounds(context),
      this.#config,
      this.#assets
    );
  }

  drawGrid({ ctx, width, height, activePan }: MapStyleContext): void {
    ctx.strokeStyle = this.#config.gridColor;
    ctx.lineWidth = 1;
    const gridSize = 80;
    const maxDim = Math.max(width, height);

    ctx.beginPath();
    for (let r = gridSize; r < maxDim; r += gridSize) {
      ctx.arc(activePan.x, activePan.y, r, 0, 2 * Math.PI);
    }
    ctx.stroke();

    ctx.beginPath();
    const spokes = 12;
    for (let i = 0; i < spokes; i++) {
      const rad = (i * 2 * Math.PI) / spokes;
      const x = Math.cos(rad) * maxDim;
      const y = Math.sin(rad) * maxDim;
      ctx.moveTo(activePan.x, activePan.y);
      ctx.lineTo(activePan.x + x, activePan.y + y);
    }
    ctx.stroke();
  }

  drawDecorations(context: MapStyleContext): void {
    ParchmentBackgroundRenderer.drawDecorations(context, this.#config, this.#assets);
  }

  drawOrbits(
    { ctx, activeZoom, positions, project, isPrimary, activeSphere, isExport }: MapStyleContext,
    activeVisibleObjects: CelestialObject[]
  ): void {
    for (const obj of activeVisibleObjects) {
      if (obj.type === 'constellation' || obj.type === 'note' || obj.type === 'legend') continue;

      let px = 0;
      let py = 0;
      if (obj.orbitedObjectName && obj.orbitedObjectName !== obj.name) {
        const parentPos = positions[obj.orbitedObjectName];
        if (parentPos) {
          px = parentPos.x;
          py = parentPos.y;
        }
      }

      const parentProj = project(px, py);
      const orbitRadius = (obj.distanceOrbited || 0) * activeZoom;

      if (orbitRadius > 0) {
        ctx.beginPath();
        const e = Math.min(Math.max(obj.orbitEccentricity || 0, 0), 0.99);
        const rotRad = ((obj.orbitRotation || 0) * Math.PI) / 180;

        if (e <= 0) {
          ctx.arc(parentProj.x, parentProj.y, orbitRadius, 0, 2 * Math.PI);
        } else {
          const c = orbitRadius * e;
          const cx = parentProj.x - c * Math.cos(rotRad);
          const cy = parentProj.y - c * Math.sin(rotRad);
          const b = orbitRadius * Math.sqrt(1 - e * e);
          ctx.ellipse(cx, cy, orbitRadius, b, rotRad, 0, 2 * Math.PI);
        }

        const exportScale = isExport ? 2.5 : 1.0;
        const isPrimaryOrbit = isPrimary(obj);
        ctx.lineWidth = (isPrimaryOrbit ? 1.5 : 1.0) * exportScale;

        const strength = activeSphere?.orbitalDrawStrength ?? 1.0;
        const dashLength = (isPrimaryOrbit ? 3 : 2) * exportScale;
        const gapLength = (isPrimaryOrbit ? 4 : 5) * exportScale;

        const baseAlpha = isPrimaryOrbit
          ? this.#config.primaryOrbitAlpha
          : this.#config.secondaryOrbitAlpha;
        const finalAlpha = Math.min(1.0, baseAlpha * strength);
        const rgb = isPrimaryOrbit ? this.#config.primaryOrbitRgb : this.#config.secondaryOrbitRgb;

        ctx.setLineDash([dashLength, gapLength]);
        ctx.strokeStyle = `rgba(${rgb}, ${finalAlpha})`;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  drawShell(
    { ctx, activeSphere }: MapStyleContext,
    shellRadius: number,
    shellProj: { x: number; y: number }
  ): void {
    ctx.save();

    if (this.#config.shellShadowColor) {
      ctx.shadowColor = this.#config.shellShadowColor;
      ctx.shadowBlur = 10;
    } else {
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
    }
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    ctx.beginPath();
    ctx.arc(shellProj.x, shellProj.y, Math.max(0, shellRadius), 0, 2 * Math.PI);
    ctx.strokeStyle = this.#config.shellStrokeColor;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(shellProj.x, shellProj.y, Math.max(0, shellRadius - 5), 0, 2 * Math.PI);
    ctx.lineWidth = 1;
    ctx.strokeStyle = this.#config.shellInnerStrokeColor;
    ctx.stroke();

    ctx.restore();

    const fontSize = shellRadius * 0.058;
    const offset = shellRadius * 0.04;

    ctx.font = `bold ${fontSize}px ${this.#config.titleFontFamily}`;
    ctx.fillStyle = this.#config.strokeColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(
      (activeSphere?.sphereName || 'CRYSTAL SHELL').toUpperCase() + ' SHELL',
      shellProj.x,
      shellProj.y - shellRadius - offset
    );
  }

  drawBodies(
    { ctx, activeZoom, positions, project, activeSphere, isExport }: MapStyleContext,
    activeVisibleObjects: CelestialObject[]
  ): void {
    const exportScale = isExport ? 2.5 : 1.0;
    const maxDist = this.#computeMaxVisibleReachAU(activeVisibleObjects);

    for (const obj of activeVisibleObjects) {
      if (obj.type === 'note' || obj.type === 'legend') continue;
      const pos = positions[obj.name];
      if (!pos) continue;

      let px = 0;
      let py = 0;
      if (obj.orbitedObjectName) {
        const parentPos = positions[obj.orbitedObjectName];
        if (parentPos) {
          px = parentPos.x;
          py = parentPos.y;
        }
      }
      const parentProj = project(px, py);
      const proj = project(pos.x, pos.y);
      const renderSize = this.#computeBodyRenderSize(obj, maxDist, activeZoom, activeSphere, exportScale);

      if (obj.type === 'cloud' && (obj.distanceOrbited || 0) <= 0) continue;

      const { bodyFill, bodyStroke } = getBodyColors(
        obj,
        !this.#config.isDarkTheme,
        this.#config.backgroundColor,
        this.#config.strokeColor,
        this.#config.goldColor
      );
      const orbitR = (obj.distanceOrbited || 0) * activeZoom;

      drawSolidBody({
        ctx,
        x: proj.x,
        y: proj.y,
        obj,
        size: renderSize,
        bodyFill,
        bodyStroke,
        drawEquatorialDetail: false,
        zoom: activeZoom,
        isBookmarkView: false,
        parentX: parentProj.x,
        parentY: parentProj.y,
        orbitRadius: orbitR,
        orbitAngle: pos.angle,
        isExport,
        exportScale,
      });

      if (
        obj.type !== 'cloud' &&
        obj.isStationary &&
        obj.type !== 'star' &&
        obj.type !== 'constellation' &&
        obj.type !== 'living_world'
      ) {
        drawStationaryIndicator(ctx, proj.x, proj.y, renderSize, this.#config.mutedColor);
      }
    }
  }

  #drawLabels(
    { ctx, activeZoom, positions, project, activeSphere, isExport }: MapStyleContext,
    activeVisibleObjects: CelestialObject[]
  ): void {
    const exportScale = isExport ? 2.5 : 1.0;
    const maxDist = this.#computeMaxVisibleReachAU(activeVisibleObjects);

    for (const obj of activeVisibleObjects) {
      if (obj.type === 'note' || obj.type === 'legend') continue;
      const pos = positions[obj.name];
      if (!pos) continue;

      const shouldLabel = obj.type !== 'moon' || activeZoom > 150;
      if (!shouldLabel) continue;

      const proj = project(pos.x, pos.y);
      const renderSize = this.#computeBodyRenderSize(obj, maxDist, activeZoom, activeSphere, exportScale);

      const starFontSize = Math.round(16 * exportScale);
      const defaultFontSize = Math.round(14 * exportScale);

      ctx.font =
        obj.type === 'star'
          ? `bold ${starFontSize}px ${this.#config.starFontFamily}`
          : `500 ${defaultFontSize}px ${this.#config.defaultFontFamily}`;

      if (obj.type === 'constellation') {
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (activeSphere?.navTitleStrike) {
          ctx.save();
          ctx.strokeStyle = this.#config.titleStrikeColor || '#e0caa6';
          ctx.lineWidth = starFontSize * 0.15;
          ctx.lineJoin = 'round';
          ctx.strokeText(obj.name, proj.x, proj.y);
          ctx.restore();
        }

        ctx.fillText(obj.name, proj.x, proj.y);
      } else {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const titleY = proj.y + renderSize + 5 * exportScale;
        const fontSize = obj.type === 'star' ? starFontSize : defaultFontSize;

        if (activeSphere?.navTitleStrike) {
          ctx.save();
          ctx.strokeStyle = this.#config.titleStrikeColor || '#e0caa6';
          ctx.lineWidth = fontSize * 0.15 + 1;
          ctx.lineJoin = 'round';
          ctx.strokeText(obj.name, proj.x, titleY);
          ctx.restore();
        }

        ctx.fillStyle = this.#config.strokeColor;
        ctx.fillText(obj.name, proj.x, titleY);
      }
    }
  }

  drawScaleBar({ ctx, width, height, activeZoom }: MapStyleContext): void {
    if (activeZoom <= 0) return;
    const scaleBarWidth = 50;
    const auRepresented = scaleBarWidth / activeZoom;

    const padding = 20;
    const barX = width - padding - scaleBarWidth;
    const barY = height - padding;

    ctx.beginPath();
    ctx.moveTo(barX, barY - 5);
    ctx.lineTo(barX, barY);
    ctx.lineTo(barX + scaleBarWidth, barY);
    ctx.lineTo(barX + scaleBarWidth, barY - 5);

    ctx.strokeStyle = this.#config.strokeColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    const scaleLabel =
      auRepresented >= 0.1
        ? `${auRepresented.toFixed(2)} AU`
        : `${Math.round(ScaleManager.auToMiles(auRepresented)).toLocaleString()} mi`;

    ctx.font = `500 10px ${this.#config.defaultFontFamily}`;
    ctx.fillStyle = this.#config.strokeColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(scaleLabel, barX + scaleBarWidth / 2, barY - 8);
  }

  drawForeground(context: MapStyleContext): void {
    ParchmentBackgroundRenderer.drawForeground(context, this.#assets);
  }

  render(context: MapStyleContext): void {
    const bounds = this.#getScrollBounds(context);
    const shellProj = context.project(0, 0);

    this.drawBackground(context, bounds);
    this.drawGrid(context);
    this.drawDecorations(context);
    this.drawOrbits(context, context.visibleObjects);

    this.drawShell(context, bounds.shellRadiusPx, shellProj);
    this.drawBodies(context, context.visibleObjects);
    this.#drawLabels(context, context.visibleObjects);
    this.#drawNotes(context, context.visibleObjects);
    this.#drawLegends(context, context.visibleObjects);
    this.#drawSystemDirectory(context, bounds);

    this.drawScaleBar(context);
    this.drawForeground(context);
  }

  #drawNotes(context: MapStyleContext, visibleObjects: CelestialObject[]): void {
    NoteRenderer.draw(context, visibleObjects, this.#config);
  }

  #drawLegends(context: MapStyleContext, visibleObjects: CelestialObject[]): void {
    LegendRenderer.draw(context, visibleObjects, this.#config, (name) => this.#assets.getIcon(name));
  }

  #drawSystemDirectory(context: MapStyleContext, bounds: ScrollBounds): void {
    SystemDirectoryRenderer.draw(
      context,
      bounds,
      this.#config,
      this.#assets.isLoaded,
      (name) => this.#assets.getIcon(name)
    );
  }
}
