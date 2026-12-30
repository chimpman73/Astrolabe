export type ShapePathDrawer = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number
) => void;

const IRREGULAR_POINTS: readonly [number, number][] = [
  [0, -1.0],
  [0.55, -0.65],
  [1.0, -0.05],
  [0.7, 0.65],
  [-0.1, 0.88],
  [-0.65, 0.55],
  [-0.95, 0.0],
  [-0.55, -0.7],
];

const IRREGULAR_RADII: readonly number[] = [1.0, 0.82, 0.95, 0.78, 0.88, 0.75, 0.92, 0.8];

const drawSphere: ShapePathDrawer = (ctx, x, y, s) => {
  ctx.arc(x, y, s, 0, 2 * Math.PI);
};

const drawElliptical: ShapePathDrawer = (ctx, x, y, s) => {
  ctx.ellipse(x, y, s, s * 0.65, 0, 0, 2 * Math.PI);
};

const SHAPE_DRAWERS: Record<string, ShapePathDrawer> = {
  sphere: drawSphere,
  disc: (ctx, x, y, s) => {
    const t = s * 0.15;
    ctx.ellipse(x, y - t, s, s * 0.35, 0, 0, 2 * Math.PI);
    ctx.moveTo(x + s, y - t);
    ctx.lineTo(x + s, y + t);
    ctx.ellipse(x, y + t, s, s * 0.35, 0, 0, Math.PI, false);
    ctx.lineTo(x - s, y - t);
  },
  pyramid: (ctx, x, y, s) => {
    ctx.moveTo(x, y - s * 1.2);
    ctx.lineTo(x + s, y + s * 0.7);
    ctx.lineTo(x - s, y + s * 0.7);
    ctx.closePath();
  },
  cluster: (ctx, x, y, s) => {
    const r = s * 0.4;
    const R = s * 0.55;
    const dx = R * 0.866;
    const dy = R * 0.5;
    ctx.moveTo(x + r, y - R);
    ctx.arc(x, y - R, r, 0, 2 * Math.PI);
    ctx.moveTo(x - dx + r, y + dy);
    ctx.arc(x - dx, y + dy, r, 0, 2 * Math.PI);
    ctx.moveTo(x + dx + r, y + dy);
    ctx.arc(x + dx, y + dy, r, 0, 2 * Math.PI);
  },
  irregular: (ctx, x, y, s) => {
    for (let i = 0; i < IRREGULAR_POINTS.length; i++) {
      const [dx, dy] = IRREGULAR_POINTS[i];
      const ir = s * IRREGULAR_RADII[i];
      if (i === 0) ctx.moveTo(x + dx * ir, y + dy * ir);
      else ctx.lineTo(x + dx * ir, y + dy * ir);
    }
    ctx.closePath();
  },
  eliptical: drawElliptical,
  elliptical: drawElliptical,
  ring: (ctx, x, y, s) => {
    ctx.arc(x, y, s, 0, 2 * Math.PI, false);
    ctx.moveTo(x + s * 0.6, y);
    ctx.arc(x, y, s * 0.6, 0, 2 * Math.PI, true);
  },
  hollow_world: (ctx, x, y, s) => {
    ctx.arc(x, y, s, 0, 2 * Math.PI, false);
    ctx.moveTo(x + s * 0.3, y);
    ctx.arc(x, y, s * 0.3, 0, 2 * Math.PI, true);
  },
  cylinder: (ctx, x, y, s) => {
    const r = s * 0.5;
    const L = s * 0.8;
    const angle = Math.PI / 4;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.moveTo(-L, -r);
    ctx.lineTo(L, -r);
    ctx.arc(L, 0, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(-L, r);
    ctx.arc(-L, 0, r, Math.PI / 2, -Math.PI / 2);
    ctx.restore();
  },
  ship: (ctx, x, y, s) => {
    ctx.moveTo(x, y - s * 1.2);
    ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.2, x + s * 0.8, y + s * 0.4);
    ctx.lineTo(x, y + s * 0.8);
    ctx.lineTo(x - s * 0.8, y + s * 0.4);
    ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.2, x, y - s * 1.2);
  },
  rectangular: (ctx, x, y, s) => {
    ctx.rect(x - s, y - s * 0.75, s * 2, s * 1.5);
  },
  castle: (ctx, x, y, s) => {
    ctx.moveTo(x - s, y + s);
    ctx.lineTo(x - s, y - s);
    ctx.lineTo(x - s * 0.5, y - s);
    ctx.lineTo(x - s * 0.5, y - s * 0.3);
    ctx.lineTo(x - s * 0.2, y - s * 0.3);
    ctx.lineTo(x - s * 0.2, y - s * 0.8);
    ctx.lineTo(x + s * 0.2, y - s * 0.8);
    ctx.lineTo(x + s * 0.2, y - s * 0.3);
    ctx.lineTo(x + s * 0.5, y - s * 0.3);
    ctx.lineTo(x + s * 0.5, y - s);
    ctx.lineTo(x + s, y - s);
    ctx.lineTo(x + s, y + s);
    ctx.closePath();
  },
  skull: (ctx, x, y, s) => {
    ctx.moveTo(x - s * 0.7, y - s * 0.2);
    ctx.bezierCurveTo(x - s * 0.7, y - s, x + s * 0.7, y - s, x + s * 0.7, y - s * 0.2);
    ctx.bezierCurveTo(x + s * 0.7, y + s * 0.3, x + s * 0.5, y + s * 0.4, x + s * 0.4, y + s * 0.4);
    ctx.lineTo(x + s * 0.3, y + s * 0.9);
    ctx.lineTo(x - s * 0.3, y + s * 0.9);
    ctx.lineTo(x - s * 0.4, y + s * 0.4);
    ctx.bezierCurveTo(x - s * 0.5, y + s * 0.4, x - s * 0.7, y + s * 0.3, x - s * 0.7, y - s * 0.2);
    ctx.closePath();

    // Eye sockets (cutouts)
    ctx.moveTo(x - s * 0.4, y - s * 0.1);
    ctx.bezierCurveTo(x - s * 0.1, y - s * 0.1, x - s * 0.1, y + s * 0.2, x - s * 0.4, y + s * 0.2);
    ctx.bezierCurveTo(x - s * 0.6, y + s * 0.2, x - s * 0.6, y - s * 0.1, x - s * 0.4, y - s * 0.1);

    ctx.moveTo(x + s * 0.4, y - s * 0.1);
    ctx.bezierCurveTo(x + s * 0.6, y - s * 0.1, x + s * 0.6, y + s * 0.2, x + s * 0.4, y + s * 0.2);
    ctx.bezierCurveTo(x + s * 0.1, y + s * 0.2, x + s * 0.1, y - s * 0.1, x + s * 0.4, y - s * 0.1);

    // Nose cutout
    ctx.moveTo(x, y + s * 0.2);
    ctx.lineTo(x + s * 0.1, y + s * 0.4);
    ctx.lineTo(x - s * 0.1, y + s * 0.4);
    ctx.closePath();
  },
};

export function registerShapePath(name: string, drawer: ShapePathDrawer): void {
  SHAPE_DRAWERS[name] = drawer;
}

export function drawRegisteredShapePath(
  ctx: CanvasRenderingContext2D,
  shape: string,
  x: number,
  y: number,
  s: number
): void {
  const drawer = SHAPE_DRAWERS[shape] ?? drawSphere;
  drawer(ctx, x, y, s);
}
