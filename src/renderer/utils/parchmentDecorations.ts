import { ParchmentDecoration } from '../../types/renderer';

const DECORATION_TYPES: readonly ParchmentDecoration['type'][] = [
  'ink',
  'ink',
  'ink',
  'coffee',
  'burn',
];

/**
 * Generates randomized parchment stain/burn decorations distributed around a system radius.
 */
export function generateParchmentDecorations(maxRadius: number): ParchmentDecoration[] {
  const numDecorations = Math.floor(Math.random() * 5) + 5;
  const decorations: ParchmentDecoration[] = [];
  const minRadius = maxRadius * 0.4;

  for (let i = 0; i < numDecorations; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = minRadius + Math.random() * (maxRadius * 1.5 - minRadius);
    decorations.push({
      type: DECORATION_TYPES[Math.floor(Math.random() * DECORATION_TYPES.length)],
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      rotation: Math.random() * Math.PI * 2,
      scale: 0.5 + Math.random() * 1.5,
      opacity: 0.15 + Math.random() * 0.25,
    });
  }

  return decorations;
}
