import React from 'react';
import { ElementAffinity } from '../../../../types/astrolabe';
import { getElementColor } from '../../../utils/canvasRenderer';
import fireSvgUrl from '../../../../../assets/elements/fire.svg';
import waterSvgUrl from '../../../../../assets/elements/water.svg';
import earthSvgUrl from '../../../../../assets/elements/earth.svg';
import airSvgUrl from '../../../../../assets/elements/air.svg';
import mixedSvgUrl from '../../../../../assets/elements/mixed.svg';
import noneSvgUrl from '../../../../../assets/elements/none.svg';

const ELEMENT_SVG_URLS: Record<string, string> = {
  fire: fireSvgUrl,
  water: waterSvgUrl,
  earth: earthSvgUrl,
  air: airSvgUrl,
  mixed: mixedSvgUrl,
  none: noneSvgUrl,
};

interface ElementAffinitySelectProps {
  value: ElementAffinity | null | undefined;
  onChange: (value: ElementAffinity | null) => void;
  showIcon?: boolean;
  label?: string;
  inline?: boolean;
}

export const ElementAffinitySelect: React.FC<ElementAffinitySelectProps> = ({
  value,
  onChange,
  showIcon = false,
  label = 'Element Affinity',
  inline = false,
}) => {
  const selectEl = (
    <select
      className="editor-select"
      value={value ?? ''}
      onChange={(e) => onChange((e.target.value || null) as ElementAffinity | null)}
      title="Elemental Affinity"
    >
      <option value="">None</option>
      <option value="fire">🔥 Fire</option>
      <option value="water">💧 Water</option>
      <option value="earth">🪨 Earth</option>
      <option value="air">💨 Air</option>
      <option value="mixed">🌿 Mixed</option>
      <option value="none">⋄ No Affinity</option>
    </select>
  );

  if (inline) {
    return selectEl;
  }

  return (
    <div className="editor-form-group editor-col">
      <label>
        {label}
        {showIcon && value && (
          <span
            className="element-affinity-badge"
            style={{
              backgroundColor: getElementColor(value) || '#fff',
              WebkitMaskImage: `url("${ELEMENT_SVG_URLS[value] || ''}")`,
              maskImage: `url("${ELEMENT_SVG_URLS[value] || ''}")`,
            }}
            title={`${value} icon`}
          />
        )}
      </label>
      {selectEl}
    </div>
  );
};
