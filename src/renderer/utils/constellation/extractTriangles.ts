import { ConstellationData } from '../../../types/astrolabe';

/**
 * Extracts all unique 3-cycles (triangles) from a constellation graph's points and edges.
 */
export function extractTriangles(data: ConstellationData): [number, number, number][] {
  const n = data.points.length;
  if (n < 3) return [];

  const adj = Array.from({ length: n }, () => new Set<number>());
  const getPointIndex = (p: { x: number; y: number }): number =>
    data.points.findIndex((pt) => Math.abs(pt.x - p.x) < 0.001 && Math.abs(pt.y - p.y) < 0.001);

  for (const edge of data.edges) {
    const u = getPointIndex(edge.p1);
    const v = getPointIndex(edge.p2);
    if (u !== -1 && v !== -1 && u !== v) {
      adj[u].add(v);
      adj[v].add(u);
    }
  }

  const triangles: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    for (const j of adj[i]) {
      if (j > i) {
        for (const k of adj[j]) {
          if (k > j && adj[i].has(k)) {
            triangles.push([i, j, k]);
          }
        }
      }
    }
  }
  return triangles;
}
