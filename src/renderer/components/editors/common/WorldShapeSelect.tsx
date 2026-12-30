import React from 'react';
import { WorldShape } from '../../../../types/astrolabe';

interface WorldShapeSelectProps {
  value: WorldShape | undefined;
  onChange: (shape: WorldShape) => void;
  mode?: 'world' | 'station';
  title?: string;
}

export const WorldShapeSelect: React.FC<WorldShapeSelectProps> = ({
  value,
  onChange,
  mode = 'world',
  title = 'World Shape',
}) => {
  if (mode === 'station') {
    return (
      <select
        className="editor-select"
        value={value ?? 'ring'}
        onChange={(e) => onChange(e.target.value as WorldShape)}
        title={title}
      >
        <option value="ring">◎ Ring</option>
        <option value="cylinder">▱ Cylinder</option>
        <option value="ship">⬖ Ship</option>
        <option value="castle">🏰 Castle</option>
        <option value="skull">💀 Skull</option>
      </select>
    );
  }

  return (
    <select
      className="editor-select"
      value={value ?? 'sphere'}
      onChange={(e) => onChange(e.target.value as WorldShape)}
      title={title}
    >
      <option value="sphere">● Sphere (Default)</option>
      <option value="disc">⬡ Disc World</option>
      <option value="pyramid">△ Pyramid World</option>
      <option value="cluster">⊛ Cluster World</option>
      <option value="irregular">✦ Irregular</option>
      <option value="elliptical">⬭ Elliptical</option>
      <option value="rectangular">▭ Rectangular</option>
      <option value="hollow_world">◎ Hollow World</option>
      <option value="custom">⚙️ Custom SVG</option>
    </select>
  );
};
