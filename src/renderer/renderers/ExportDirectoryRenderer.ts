import { CelestialObject, CrystalSphere, ToastMessage } from '../../types/astrolabe';
import { MapStyleContext, INavigationChartRenderer } from '../../types/renderer';
import {
  calculateShellRadiusAU,
  cullSubOrbiters,
  NAV_CHART_LAYOUT_RATIOS,
} from '../utils/sphereLayout';
import { calculateSystemPositions } from '../utils/orbitMath';
import { saveCanvasExport } from '../utils/exportHelper';
import { AutoFitCalculator } from '../utils/AutoFitCalculator';

export interface ExportNavigationChartParams {
  mapTheme: 'parchment' | 'space';
  activeSphere: CrystalSphere | null;
  currentSystemDate: number;
  objects: CelestialObject[];
  visibleObjects: CelestialObject[];
  isPrimary: (obj: CelestialObject) => boolean;
  setToastMessage: (msg: ToastMessage | null) => void;
  renderer: INavigationChartRenderer;
}

export async function exportNavigationChart(params: ExportNavigationChartParams): Promise<void> {
  const { activeSphere, currentSystemDate, objects, visibleObjects, isPrimary, renderer, setToastMessage } = params;

  const shellRadiusAU = calculateShellRadiusAU(activeSphere, objects, isPrimary);

  // High-res output scaled to match NavigationChartRenderer's exact parchment geometry
  const exportZoom = 1200 / shellRadiusAU;
  const shellRadiusPx = shellRadiusAU * exportZoom;

  const topMarginPx = shellRadiusPx * NAV_CHART_LAYOUT_RATIOS.TOP_MARGIN + 20;
  const rightMarginPx = shellRadiusPx * NAV_CHART_LAYOUT_RATIOS.RIGHT_MARGIN - 10;
  const leftMarginPx = shellRadiusPx * NAV_CHART_LAYOUT_RATIOS.LEFT_MARGIN;

  const exportWidth = Math.round(leftMarginPx + rightMarginPx);
  const exportHeight = Math.round(topMarginPx * 2);

  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = exportWidth;
  exportCanvas.height = exportHeight;
  const ctx = exportCanvas.getContext('2d');
  if (!ctx) return;

  const exportPan = {
    x: leftMarginPx,
    y: topMarginPx,
  };

  const positions = activeSphere ? calculateSystemPositions(activeSphere, currentSystemDate) : {};
  const project = (xModel: number, yModel: number) => ({
    x: exportPan.x + xModel * exportZoom,
    y: exportPan.y + yModel * exportZoom,
  });

  const activeVisibleObjects = cullSubOrbiters(visibleObjects, objects, exportZoom, isPrimary);
  const baseZoom = activeSphere
    ? AutoFitCalculator.calculateAutoFit({ width: 1200, height: 800 }, activeSphere).zoom
    : 1;

  const context: MapStyleContext = {
    ctx,
    width: exportWidth,
    height: exportHeight,
    activeZoom: exportZoom,
    baseZoom,
    activePan: exportPan,
    objects,
    visibleObjects: activeVisibleObjects,
    positions,
    activeSphere,
    currentSystemDate,
    isPrimary,
    project,
    fontsLoaded: true,
    isExport: true,
    selectedObjectId: null,
  };

  renderer.render(context);

  const dataUrl = exportCanvas.toDataURL('image/png');
  const defaultName = `${(activeSphere?.sphereName || 'crystal_sphere').toLowerCase().replace(/[^a-z0-9]/g, '_')}_system_nav_chart.png`;

  await saveCanvasExport(dataUrl, defaultName, 'Navigation Chart', setToastMessage);
}
