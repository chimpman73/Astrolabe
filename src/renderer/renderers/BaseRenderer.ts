import { RenderContext } from '../../types/renderer';
import { shapeManager } from '../utils/ShapeManager';
import { drawRegisteredShapePath } from './ShapeRegistry';

export abstract class BaseRenderer {
  public abstract draw(context: RenderContext): void;

  protected drawShapePath(
    ctx: CanvasRenderingContext2D,
    shape: string,
    x: number,
    y: number,
    s: number,
    customShapeName?: string
  ): Path2D | void {
    ctx.beginPath();
    if (shape === 'custom' && customShapeName) {
      const path = shapeManager.getCachedPath(customShapeName);
      if (path) {
        return path;
      }
    }
    drawRegisteredShapePath(ctx, shape, x, y, s);
  }

  protected applyCustomShapeTransform(ctx: CanvasRenderingContext2D, customShapeName: string | undefined, x: number, y: number, size: number, shapeRotation: number = 0): number {
    ctx.translate(x, y);
    if (shapeRotation !== 0) {
      ctx.rotate((shapeRotation * Math.PI) / 180);
    }
    const bounds = shapeManager.getCachedBounds(customShapeName ?? '');
    let cx = 50, cy = 50, maxDim = 100;
    if (bounds && bounds.w > 0 && bounds.h > 0) {
      cx = bounds.x + bounds.w / 2;
      cy = bounds.y + bounds.h / 2;
      maxDim = Math.max(bounds.w, bounds.h);
    }
    
    const scale = (2 * size) / maxDim;
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);
    return maxDim;
  }

  protected drawBaseSolid(context: RenderContext): void {
    const { ctx, x, y, obj, size, bodyFill, bodyStroke } = context;
    const shape = obj.worldShape ?? 'sphere';
    
    ctx.fillStyle = bodyFill;
    ctx.lineWidth = obj.type === 'star' ? 2 : 1.5;
    
    // If it's a hollow shape and it's small, thin the stroke so the hole remains visible
    if ((shape === 'hollow_world' || shape === 'ring') && size < 6) {
      ctx.lineWidth = Math.min(ctx.lineWidth, size * 0.15);
    }
    
    ctx.strokeStyle = bodyStroke;

    if (
      shape === 'custom' &&
      obj.customShapeName &&
      this.drawCustomShape(ctx, obj.customShapeName, x, y, size, obj.shapeRotation, 1.5)
    ) {
      return;
    }

    this.drawShapePath(ctx, shape, x, y, size, obj.customShapeName);
    ctx.fill();
    ctx.stroke();
  }

  protected drawCustomShape(
    ctx: CanvasRenderingContext2D,
    shapeName: string,
    x: number,
    y: number,
    size: number,
    rotationDegrees?: number,
    baseStrokeWidth = 1.5
  ): boolean {
    const path = shapeManager.getCachedPath(shapeName);
    if (!path) return false;
    ctx.save();
    const maxDim = this.applyCustomShapeTransform(ctx, shapeName, x, y, size, rotationDegrees);
    const scale = (2 * size) / maxDim;
    ctx.lineWidth = baseStrokeWidth / scale;
    ctx.fill(path);
    ctx.stroke(path);
    ctx.restore();
    return true;
  }
}
