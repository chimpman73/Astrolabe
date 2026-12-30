import {
  ConstellationPoint,
  ConstellationEdge,
  ConstellationData,
} from '../../../types/astrolabe';

export type { ConstellationPoint, ConstellationEdge, ConstellationData };

export interface IConstellationStrategy {
  /**
   * Generates a constellation graph (points and connecting edges) from an SVG path.
   * @param pathData The raw d="..." string.
   * @param path2d The Path2D object representing the shape (useful for isPointInPath).
   * @param detailLevel A numeric parameter controlling the density/complexity of the graph.
   * @param randomSeed Optional string to seed random placement for determinism.
   */
  generate(
    pathData: string,
    path2d: Path2D,
    detailLevel: number,
    randomSeed: string
  ): ConstellationData;
}
