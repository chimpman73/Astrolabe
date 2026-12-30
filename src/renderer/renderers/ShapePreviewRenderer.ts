import { OutlineStrategy } from '../utils/constellation/OutlineStrategy';

interface GraphPoint {
  x: number;
  y: number;
}

interface GraphEdge {
  p1: GraphPoint;
  p2: GraphPoint;
}

interface GraphPreviewData {
  points?: GraphPoint[];
  edges?: GraphEdge[];
}

const PREVIEW_BG = '#0f172a';
const PREVIEW_PADDING = 20;
const PREVIEW_SCALE = 1.4;

export function extractSvgPathData(svgStr: string | null): string | null {
  if (!svgStr) return null;
  const trimmed = svgStr.trim();
  if (!trimmed.startsWith('<')) return trimmed;
  const match = trimmed.match(/<path[^>]*d=["']([^"']+)["']/i);
  return match?.[1] ?? null;
}

export function rasterizeSvgToBase64(svgContent: string): string {
  const pathData = extractSvgPathData(svgContent);
  if (!pathData) {
    throw new Error('SVG path data not found.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = 500;
  canvas.height = 500;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context not available.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 500, 500);

  ctx.save();
  ctx.scale(5, 5);
  ctx.fillStyle = '#000000';
  ctx.fill(new Path2D(pathData));
  ctx.restore();

  return canvas.toDataURL('image/png').replace(/^data:image\/png;base64,/, '');
}

export function renderSolidPreview(
  canvas: HTMLCanvasElement,
  path2d: Path2D
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = PREVIEW_BG;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(PREVIEW_PADDING, PREVIEW_PADDING);
  ctx.scale(PREVIEW_SCALE, PREVIEW_SCALE);
  ctx.fillStyle = 'rgba(224, 202, 166, 0.95)';
  ctx.shadowColor = 'rgba(255, 215, 0, 0.4)';
  ctx.shadowBlur = 10;
  ctx.fill(path2d);
  ctx.restore();
}

export function renderConstellationGraphPreview(
  canvas: HTMLCanvasElement,
  graph: GraphPreviewData | null | undefined
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx || !graph) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = PREVIEW_BG;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 3]);

  for (const edge of graph.edges || []) {
    ctx.beginPath();
    ctx.moveTo(edge.p1.x * PREVIEW_SCALE + PREVIEW_PADDING, edge.p1.y * PREVIEW_SCALE + PREVIEW_PADDING);
    ctx.lineTo(edge.p2.x * PREVIEW_SCALE + PREVIEW_PADDING, edge.p2.y * PREVIEW_SCALE + PREVIEW_PADDING);
    ctx.stroke();
  }

  ctx.setLineDash([]);
  for (const pt of graph.points || []) {
    const cx = pt.x * PREVIEW_SCALE + PREVIEW_PADDING;
    const cy = pt.y * PREVIEW_SCALE + PREVIEW_PADDING;

    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 6);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.3, 'rgba(125, 211, 252, 0.6)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, 2 * Math.PI);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 1.5, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

export function renderShapePreviews(params: {
  svgContent: string;
  skeletonData: Record<number, GraphPreviewData> | null;
  selectedLOD: number;
  silhouetteCanvas: HTMLCanvasElement | null;
  outlineCanvas: HTMLCanvasElement | null;
  constellationCanvas: HTMLCanvasElement | null;
}): void {
  const pathData = extractSvgPathData(params.svgContent);
  if (!pathData) return;

  const path2d = new Path2D(pathData);
  const outlineStrategy = new OutlineStrategy();
  const outlineData = outlineStrategy.generate(pathData, path2d, params.selectedLOD, 'preview_seed');

  if (params.silhouetteCanvas) {
    renderSolidPreview(params.silhouetteCanvas, path2d);
  }
  if (params.outlineCanvas) {
    renderConstellationGraphPreview(params.outlineCanvas, outlineData);
  }
  if (params.constellationCanvas && params.skeletonData) {
    renderConstellationGraphPreview(params.constellationCanvas, params.skeletonData[params.selectedLOD]);
  }
}
