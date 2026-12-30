import React from 'react';
import { shapeManager } from '../../../utils/ShapeManager';

interface CustomShapeSelectorProps {
  customShapeName: string;
  shapeRotation: number;
  label?: string;
  onChange: (updated: { customShapeName: string; shapeRotation: number }) => void;
}

export const CustomShapeSelector: React.FC<CustomShapeSelectorProps> = ({
  customShapeName,
  shapeRotation,
  label = 'Custom Shape',
  onChange,
}) => {
  return (
    <div className="editor-inline-row">
      <div className="editor-form-group editor-col">
        <label className="editor-label-row">
          <span>{label}</span>
        </label>
        <select
          className="editor-select editor-full-width"
          value={customShapeName || ''}
          onChange={(e) => onChange({ customShapeName: e.target.value, shapeRotation })}
        >
          <option value="">-- Select Shape --</option>
          {shapeManager.getAvailableShapes().map((shape) => (
            <option key={shape} value={shape}>
              {shape}
            </option>
          ))}
        </select>
      </div>
      <div className="editor-form-group editor-col">
        <label>Shape Rotation (Deg)</label>
        <input
          type="number"
          step="any"
          className="editor-input editor-full-width"
          value={shapeRotation}
          onChange={(e) =>
            onChange({ customShapeName, shapeRotation: parseFloat(e.target.value) || 0 })
          }
          title="Shape Rotation (Degrees)"
          placeholder="0"
        />
      </div>
    </div>
  );
};
