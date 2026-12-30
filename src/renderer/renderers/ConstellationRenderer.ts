import { SizeClass } from '../../types/astrolabe';
import { BaseRenderer } from './BaseRenderer';
import { RenderContext } from '../../types/renderer';
import { shapeManager } from '../utils/ShapeManager';
import { ScaleManager } from '../utils/ScaleManager';
import { PRNG } from '../utils/PRNG';

const MID_PHYSICAL_SIZE_BY_CLASS: Record<SizeClass, number> = {
  A: 5,
  B: 50,
  C: 500,
  D: 2500,
  E: 7000,
  F: 25000,
  G: 70000,
  H: 500000,
  I: 5000000,
  J: 10000000,
};

const MIXED_STAR_COLORS = ['#eab308', '#3b82f6', '#8b4513', '#ffffff', '#22c55e'] as const;

export class ConstellationRenderer extends BaseRenderer {
  public draw(context: RenderContext): void {
    const { ctx, x, y, size, obj, isBookmarkView, bodyFill } = context;

    // Never render constellations in bookmark view
    if (isBookmarkView) {
      return;
    }

    const arcMultiplier = (obj.arcDegrees || 30) / 30;
    const scaleX = size * arcMultiplier;
    const scaleY = size * arcMultiplier;
    const shapeName = obj.customShapeName || 'star';

    ctx.save();
    ctx.translate(x, y);
    if (obj.shapeRotation) {
      ctx.rotate((obj.shapeRotation * Math.PI) / 180);
    }

    const detail = obj.constellationDetail || 1;
    const starCount = obj.constellationStarCount ?? 5;
    const style: 'outline' | 'internal' = obj.constellationStyle === 'outline' ? 'outline' : 'internal';
    const seed = obj.name || 'default';

    const constellationData = shapeManager.getConstellationData(shapeName, style, detail, seed);
    if (!constellationData || constellationData.points.length === 0) {
      ctx.restore();
      return;
    }

    const w = 100;
    const h = 100;
    const cx = 50;
    const cy = 50;

    const flipX = obj.constellationFlipX ? -1 : 1;
    const sX = ((scaleX * 2) / w) * flipX;
    const sY = (scaleY * 2) / h;

    // 1) Draw background silhouette shape
    ctx.save();
    ctx.scale(sX, sY);
    ctx.translate(-cx, -cy);
    const path = shapeManager.getCachedPath(shapeName);
    if (path) {
      ctx.fillStyle = '#000000';
      ctx.globalAlpha = obj.constellationFillAlpha ?? 0.2;
      ctx.fill(path);
      ctx.globalAlpha = 1.0;
    }
    ctx.restore();

    // 2) Map points and edges into screen space
    const mappedPoints = constellationData.points.map((pt) => ({
      x: (pt.x - cx) * sX,
      y: (pt.y - cy) * sY,
    }));

    const mappedEdges = constellationData.edges.map((e) => ({
      p1: { x: (e.p1.x - cx) * sX, y: (e.p1.y - cy) * sY },
      p2: { x: (e.p2.x - cx) * sX, y: (e.p2.y - cy) * sY },
    }));

    // A1) Render closed triangles (3-cycles) for polygon depth
    if (constellationData.triangles && constellationData.triangles.length > 0) {
      ctx.save();
      ctx.fillStyle = obj.elementAffinity ? bodyFill : '#ffffff';
      ctx.globalAlpha = (obj.constellationFillAlpha ?? 0.2) * 0.7;

      for (const [i, j, k] of constellationData.triangles) {
        const p1 = mappedPoints[i];
        const p2 = mappedPoints[j];
        const p3 = mappedPoints[k];
        if (p1 && p2 && p3) {
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.lineTo(p3.x, p3.y);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // A2) Draw wireframe lines
    ctx.beginPath();
    for (const edge of mappedEdges) {
      ctx.moveTo(edge.p1.x, edge.p1.y);
      ctx.lineTo(edge.p2.x, edge.p2.y);
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();

    // B) Draw stars
    const time = context.isExport ? 0 : Date.now() / 1000;
    const rng = new PRNG(seed);

    const minClass: SizeClass = obj.constellationStarMinSizeClass || 'A';
    const maxClass: SizeClass = obj.constellationStarMaxSizeClass || 'C';
    const minPhysical = MID_PHYSICAL_SIZE_BY_CLASS[minClass] ?? 1000;
    const maxPhysical = MID_PHYSICAL_SIZE_BY_CLASS[maxClass] ?? 1000;

    const minRadius = ScaleManager.getNavChartVisualRadius(minClass, minPhysical, 'miles', context.zoom || 1);
    const maxRadius = ScaleManager.getNavChartVisualRadius(maxClass, maxPhysical, 'miles', context.zoom || 1);

    const baseStarColor = obj.elementAffinity ? bodyFill : '#ffffff';

    for (let i = 0; i < starCount; i++) {
      let pt: { x: number; y: number };

      if (mappedEdges.length > 0) {
        const edge = mappedEdges[Math.floor(rng.next() * mappedEdges.length)];
        let t = rng.next();
        const bias = rng.next();
        if (bias < 0.25) t = 0;
        else if (bias < 0.5) t = 1;

        pt = {
          x: edge.p1.x + t * (edge.p2.x - edge.p1.x),
          y: edge.p1.y + t * (edge.p2.y - edge.p1.y),
        };
      } else {
        pt = mappedPoints[Math.floor(rng.next() * mappedPoints.length)];
      }

      const baseStarRadius = minRadius + rng.next() * (maxRadius - minRadius);
      const twinklePhase = rng.next() * Math.PI * 2;
      const twinkleAlpha = 0.6 + 0.4 * Math.sin(time * 3 + twinklePhase);
      const currentRadius = baseStarRadius * (0.8 + 0.2 * twinkleAlpha);

      const currentStarColor =
        obj.elementAffinity === 'mixed'
          ? MIXED_STAR_COLORS[Math.floor(rng.next() * MIXED_STAR_COLORS.length)]
          : baseStarColor;

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, currentRadius, 0, Math.PI * 2);
      ctx.fillStyle = currentStarColor;
      ctx.shadowBlur = currentRadius * 2;
      ctx.shadowColor = currentStarColor;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }
}
