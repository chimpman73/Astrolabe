import { PRNG } from '../utils/PRNG';

export interface LivingWorldLeaf {
  x: number;
  y: number;
  rand: number;
}

export interface LivingWorldGeometry {
  branches: Record<number, Path2D>;
  leavesData: LivingWorldLeaf[];
  maxRadius: number;
}

export interface LivingWorldParams {
  baseSeed: string;
  levels: number;
  density: number;
  bendFactor: number;
  hasLeaves: boolean;
}

export class LivingWorldGeometryGenerator {
  public static generate(params: LivingWorldParams): LivingWorldGeometry {
    const { baseSeed, levels, density, bendFactor, hasLeaves } = params;
    const branchPaths: Record<number, Path2D> = {};
    const leavesData: LivingWorldLeaf[] = [];

    const getBranchPath = (thickness: number): Path2D => {
      if (!branchPaths[thickness]) branchPaths[thickness] = new Path2D();
      return branchPaths[thickness];
    };

    const radiusTracker = { value: 0 };

    const traverseTree = (
      startX: number,
      startY: number,
      baseAngle: number,
      totalLength: number,
      currentLevel: number,
      pathSeed: string
    ): void => {
      if (currentLevel > levels) return;

      const rng = new PRNG(pathSeed);
      const rand = () => rng.next();
      const baseBranches = Math.max(1, Math.floor(density / 2));
      const branchSpread = currentLevel === 1 ? Math.PI * 2 : Math.PI / 1.5;

      const numBranches =
        currentLevel === 1
          ? Math.max(3, Math.floor(density))
          : baseBranches + Math.floor(rand() * 2) + 1;

      for (let i = 0; i < numBranches; i++) {
        const branchSeed = `${pathSeed}_${i}`;
        const bRng = new PRNG(branchSeed);
        const bRand = () => bRng.next();

        let branchAngle = baseAngle;
        const noiseFactor = Math.max(0.1, bendFactor * 2);
        if (currentLevel === 1) {
          branchAngle = baseAngle + (i / numBranches) * branchSpread;
          branchAngle += (bRand() - 0.5) * 0.2 * noiseFactor;
        } else {
          branchAngle =
            baseAngle -
            branchSpread / 2 +
            (numBranches > 1 ? (i / (numBranches - 1)) * branchSpread : 0);
          branchAngle += (bRand() - 0.5) * 0.4 * noiseFactor;
        }

        const branchLen = totalLength * (0.6 + bRand() * 0.4);
        const pathThickness = Math.max(1, 1.0 + (levels - currentLevel) * 1.5);

        const numNodes = 3 + Math.floor(bRand() * 4);
        const actualSegLen = branchLen / numNodes;

        let cx = startX;
        let cy = startY;
        let cAngle = branchAngle;

        const bPath = getBranchPath(pathThickness);
        bPath.moveTo(cx, cy);

        const nodes: { x: number; y: number; angle: number }[] = [];

        for (let n = 0; n < numNodes; n++) {
          cAngle += (bRand() - 0.5) * bendFactor;
          cx += Math.cos(cAngle) * actualSegLen;
          cy += Math.sin(cAngle) * actualSegLen;
          bPath.lineTo(cx, cy);
          nodes.push({ x: cx, y: cy, angle: cAngle });

          const dist = Math.sqrt(cx * cx + cy * cy);
          if (dist > radiusTracker.value) radiusTracker.value = dist;
        }

        if (currentLevel < levels) {
          traverseTree(cx, cy, cAngle, branchLen * 0.75, currentLevel + 1, `${branchSeed}_tip`);

          const doSide = currentLevel === 1 || bRand() > 0.4;
          if (nodes.length > 1 && doSide) {
            const rNodeIdx = Math.floor(bRand() * (nodes.length - 1));
            const rNode = nodes[rNodeIdx];
            const sideAngleOff = (bRand() > 0.5 ? 0.8 : -0.8) * (bendFactor > 0 ? 1 : 0);
            traverseTree(
              rNode.x,
              rNode.y,
              rNode.angle + sideAngleOff,
              branchLen * 0.6,
              currentLevel + 1,
              `${branchSeed}_side`
            );
          }
        }

        if (currentLevel === levels && hasLeaves) {
          leavesData.push({ x: cx, y: cy, rand: bRand() });
        }
      }
    };

    const maxLevelsSum = (1 - Math.pow(0.75, levels)) / (1 - 0.75);
    const unscaledInitial = 1 / maxLevelsSum;
    traverseTree(0, 0, 0, unscaledInitial, 1, baseSeed);

    return {
      branches: branchPaths,
      leavesData,
      maxRadius: radiusTracker.value,
    };
  }
}
