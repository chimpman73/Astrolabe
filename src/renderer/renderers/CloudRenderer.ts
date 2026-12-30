import { BaseRenderer } from './BaseRenderer';
import { RenderContext } from '../../types/renderer';
import { ScaleManager } from '../utils/ScaleManager';
import { PRNG } from '../utils/PRNG';

interface CloudArcGeometry {
  originX: number;
  originY: number;
  baseRadius: number;
  centerAngle: number;
  halfAngle: number;
  numSegments: number;
  alpha: number;
}

export class CloudRenderer extends BaseRenderer {
  #drawCloudArc(
    ctx: CanvasRenderingContext2D,
    numSegments: number,
    isFullRing: boolean,
    amp: number,
    numBumps: number,
    isReverse: boolean,
    calculatePoint: (nx: number, envelope: number, bump: number) => { x: number; y: number }
  ): void {
    const start = isReverse ? numSegments : 0;
    const end = isReverse ? -1 : numSegments + 1;
    const step = isReverse ? -1 : 1;

    for (let i = start; i !== end; i += step) {
      const t = i / numSegments;
      const nx = -1 + 2 * t;
      const envelope = isFullRing ? 1 : 1 - nx * nx;
      const bump = 1 - amp + amp * Math.cos(nx * Math.PI * numBumps);

      const pt = calculatePoint(nx, envelope, bump);
      if (i === start && !isReverse) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
  }

  #resolveGeometry(context: RenderContext, arcDegrees: number): CloudArcGeometry | null {
    const {
      obj,
      isBookmarkView,
      parentX,
      parentY,
      orbitRadius,
      orbitAngle,
      bookmarkWidth,
      bookmarkCenterY,
      bookmarkR,
    } = context;

    if (isBookmarkView) {
      if (
        bookmarkWidth === undefined ||
        bookmarkCenterY === undefined ||
        bookmarkR === undefined ||
        parentX === undefined
      ) {
        return null;
      }
      const halfAngle = Math.min(Math.PI / 2, (arcDegrees / 2) * (Math.PI / 180));
      const cloudW = bookmarkR * halfAngle * 2;
      return {
        originX: parentX,
        originY: bookmarkCenterY,
        baseRadius: bookmarkR,
        centerAngle: orbitAngle !== undefined ? orbitAngle * (Math.PI / 180) : 1.5 * Math.PI,
        halfAngle,
        numSegments: Math.max(100, Math.floor(cloudW)),
        alpha: obj.cloudTransparency ?? 0.35,
      };
    }

    if (
      parentX === undefined ||
      parentY === undefined ||
      orbitRadius === undefined ||
      orbitAngle === undefined ||
      (obj.distanceOrbited || 0) <= 0
    ) {
      return null;
    }

    return {
      originX: parentX,
      originY: parentY,
      baseRadius: orbitRadius,
      centerAngle: orbitAngle * (Math.PI / 180),
      halfAngle: (arcDegrees / 2) * (Math.PI / 180),
      numSegments: Math.max(40, Math.floor(arcDegrees * 1.5)),
      alpha: obj.cloudTransparency ?? 0.45,
    };
  }

  public draw(context: RenderContext): void {
    const { ctx, obj, size, bodyFill, bodyStroke, isBookmarkView, bookmarkWidth } = context;

    const arcDegrees = obj.arcDegrees ?? 30;
    const isFullRing = arcDegrees >= 359;
    const numBumps = Math.max(3, Math.floor(arcDegrees / 20));
    const amp = (obj.cloudiness ?? 0.5) * (isBookmarkView ? 0.4 : 0.3);
    const halfH = Math.max(8, size * 1.5);

    const geom = this.#resolveGeometry(context, arcDegrees);
    if (!geom) return;

    ctx.save();
    try {
      ctx.globalAlpha = geom.alpha;
      ctx.fillStyle = bodyFill;
      ctx.beginPath();

      this.#drawCloudArc(ctx, geom.numSegments, isFullRing, amp, numBumps, false, (nx, envelope, bump) => {
        const angle = geom.centerAngle + nx * geom.halfAngle;
        const rOuter = geom.baseRadius + halfH * envelope * bump;
        return {
          x: geom.originX + rOuter * Math.cos(angle),
          y: geom.originY + rOuter * Math.sin(angle),
        };
      });

      this.#drawCloudArc(ctx, geom.numSegments, isFullRing, amp, numBumps, true, (nx, envelope, bump) => {
        const angle = geom.centerAngle + nx * geom.halfAngle;
        const rInner = Math.max(0, geom.baseRadius - halfH * envelope * bump);
        return {
          x: geom.originX + rInner * Math.cos(angle),
          y: geom.originY + rInner * Math.sin(angle),
        };
      });

      ctx.closePath();
      ctx.fill();
    } finally {
      ctx.restore();
    }

    const density = obj.cloudObjectDensity || 0;
    if (density <= 0) return;

    const rng = new PRNG(obj.name);
    const objShape = obj.cloudObjectShape ?? 'sphere';
    const baseSizeClass = obj.cloudObjectSizeClass ?? 'A';
    const basePhysicalSize = obj.cloudObjectPhysicalSize ?? 5;

    let scaledBaseSize = 0;
    if (isBookmarkView) {
      const widthRatio = bookmarkWidth ? bookmarkWidth / 300 : 1;
      const baseCloudSize = ScaleManager.getBookmarkVisualRadius(obj.sizeClass || 'D') * widthRatio;
      const scaleFactor = size / Math.max(1, baseCloudSize);
      const cloudArcScale = context.cloudArcScale ?? 1;
      scaledBaseSize =
        ScaleManager.getBookmarkVisualRadius(baseSizeClass) * widthRatio * scaleFactor * cloudArcScale;
    } else {
      scaledBaseSize = ScaleManager.getNavChartVisualRadius(
        baseSizeClass,
        basePhysicalSize,
        'miles',
        context.zoom || 1
      );
      if (context.isExport) {
        scaledBaseSize *= context.exportScale || 2.5;
      }
    }

    ctx.save();
    ctx.fillStyle = bodyFill;
    ctx.strokeStyle = bodyStroke;
    ctx.lineWidth = 1;

    for (let i = 0; i < density; i++) {
      const rndRot = rng.next() * Math.PI * 2;
      const nx = rng.next() * 2 - 1;
      const rndRadFrac = rng.next() * 2 - 1;

      let s = Math.max(0.5, scaledBaseSize * (0.7 + rng.next() * 0.6));
      if (objShape === 'custom') {
        s = Math.max(3, s);
      }

      const envelope = isFullRing ? 1 : 1 - nx * nx;
      const bump = 1 - amp + amp * Math.cos(nx * Math.PI * numBumps);
      const angle = geom.centerAngle + nx * geom.halfAngle;
      const rPos = geom.baseRadius + rndRadFrac * halfH * envelope * bump;
      const cx = geom.originX + rPos * Math.cos(angle);
      const cy = geom.originY + rPos * Math.sin(angle);

      if (objShape === 'custom' && obj.cloudObjectCustomShapeName) {
        const particleRotationDeg = (obj.cloudObjectShapeRotation || 0) + (rndRot * 180) / Math.PI;
        if (
          this.drawCustomShape(
            ctx,
            obj.cloudObjectCustomShapeName,
            cx,
            cy,
            s,
            particleRotationDeg,
            isBookmarkView ? 1 : 1.5
          )
        ) {
          continue;
        }
      }

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rndRot);
      this.drawShapePath(ctx, objShape, 0, 0, s);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}
