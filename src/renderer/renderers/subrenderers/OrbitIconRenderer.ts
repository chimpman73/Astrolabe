export type OrbitIconType = 'central' | 'standard' | 'elliptical' | 'fixed';

export function getOrbitType(obj: {
  orbitedObjectName?: string | null;
  distanceOrbited?: number;
  isStationary?: boolean;
  orbitEccentricity?: number;
}): OrbitIconType {
  if (obj.orbitedObjectName === null || (obj.distanceOrbited || 0) === 0) {
    return 'central';
  }
  if (obj.isStationary) {
    return 'fixed';
  }
  if ((obj.orbitEccentricity || 0) > 0) {
    return 'elliptical';
  }
  return 'standard';
}

export function isDrawableImage(
  img: HTMLImageElement | HTMLCanvasElement | null | undefined
): img is HTMLImageElement | HTMLCanvasElement {
  return Boolean(
    img && (img instanceof HTMLCanvasElement || (img.complete && img.naturalWidth > 0))
  );
}

/**
 * Draws an orbit-type glyph centered at (0, 0) on the given canvas context.
 * Caller is responsible for translating to the icon center.
 */
export function drawOrbitIcon(
  ctx: CanvasRenderingContext2D,
  orbitType: OrbitIconType,
  radius: number,
  color: string,
  lineWidth: number
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;

  ctx.beginPath();
  if (orbitType === 'central') {
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (orbitType === 'standard') {
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(
      Math.cos(-Math.PI / 4) * radius,
      Math.sin(-Math.PI / 4) * radius,
      radius * 0.6,
      0,
      Math.PI * 2
    );
    ctx.fill();
  } else if (orbitType === 'elliptical') {
    ctx.ellipse(0, 0, radius, radius * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(
      Math.cos(-Math.PI / 4) * radius,
      Math.sin(-Math.PI / 4) * radius * 0.5,
      radius * 0.6,
      0,
      Math.PI * 2
    );
    ctx.fill();
  } else if (orbitType === 'fixed') {
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.translate(
      Math.cos(-Math.PI / 4) * radius,
      Math.sin(-Math.PI / 4) * radius
    );
    ctx.rotate(-Math.PI / 4);
    ctx.fillRect(-radius * 0.6, -radius * 0.2, radius * 1.2, radius * 0.4);
  }
  ctx.restore();
}
