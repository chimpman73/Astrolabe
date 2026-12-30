import React from 'react';
import { CelestialObject } from '../../../../types/astrolabe';
import { CollapsibleSection } from './CollapsibleSection';

interface OrbitEditorProps {
  obj: CelestialObject;
  allObjects: CelestialObject[];
  handleUpdateObject: (id: string, updated: Partial<CelestialObject>) => void;
}

export const OrbitEditor: React.FC<OrbitEditorProps> = ({
  obj,
  allObjects,
  handleUpdateObject,
}) => {
  const id = obj.id;

  return (
    <CollapsibleSection title="Orbital Mechanics">
      <div className="editor-form-group">
        <label>Orbiting Parent &amp; Distance (AU)</label>
        <div className="editor-inline-row">
          <select
            className="editor-select editor-col"
            value={obj.orbitedObjectName || ''}
            onChange={(e) =>
              handleUpdateObject(id, {
                orbitedObjectName: e.target.value === '' ? null : e.target.value,
              })
            }
            title="Orbiting Parent"
          >
            <option value="">System Center</option>
            {allObjects
              .filter((o) => o.name !== obj.name && o.type !== 'moon')
              .map((o) => (
                <option key={o.name} value={o.name}>
                  {o.name}
                </option>
              ))}
          </select>
          <input
            type="number"
            step="any"
            className="editor-input editor-col"
            value={obj.distanceOrbited || 0}
            onChange={(e) =>
              handleUpdateObject(id, { distanceOrbited: parseFloat(e.target.value) || 0 })
            }
            title="Orbit Distance (AU)"
          />
        </div>
      </div>

      <div className="editor-form-group">
        <label>Period (Days) &amp; Initial Angle (Deg)</label>
        <div className="editor-inline-row">
          <input
            type="number"
            step="any"
            className="editor-input editor-col"
            value={obj.orbitalPeriodDays ?? ''}
            onChange={(e) =>
              handleUpdateObject(id, { orbitalPeriodDays: parseFloat(e.target.value) || 0 })
            }
            title="Orbital Period (Days)"
          />
          <div className="editor-angle-group">
            <input
              type="number"
              step="any"
              className="editor-input editor-col"
              value={obj.initialAngle ?? 0}
              onChange={(e) =>
                handleUpdateObject(id, { initialAngle: parseFloat(e.target.value) || 0 })
              }
              title="Initial Angle (Deg)"
            />
            <button
              type="button"
              onClick={() =>
                handleUpdateObject(id, { initialAngle: Math.floor(Math.random() * 360) })
              }
              className="editor-randomize-btn"
              title="Randomize Angle"
            >
              🎲
            </button>
          </div>
        </div>
      </div>

      <div className="editor-form-group">
        <label>Orbit Motion</label>
        <div className="editor-motion-group">
          {(['prograde', 'stationary', 'retrograde'] as const).map((motion) => {
            const isActive =
              motion === 'stationary'
                ? !!obj.isStationary
                : !obj.isStationary && (obj.orbitDirection ?? 'prograde') === motion;
            return (
              <button
                key={motion}
                type="button"
                onClick={() =>
                  handleUpdateObject(id, {
                    isStationary: motion === 'stationary',
                    orbitDirection: motion !== 'stationary' ? motion : obj.orbitDirection,
                  })
                }
                className={`editor-motion-btn ${isActive ? 'is-active' : ''}`}
              >
                {motion === 'prograde'
                  ? '▶ PROGRADE'
                  : motion === 'stationary'
                  ? '◆ FIXED'
                  : '◄ RETROGRADE'}
              </button>
            );
          })}
        </div>
      </div>

      <div className="editor-form-group editor-advanced-orbit">
        <label className="editor-accent-label">Advanced Orbit</label>
        <div className="editor-stack-sm">
          <div>
            <label className="editor-sublabel">Eccentricity (0.0 to 0.99)</label>
            <div className="editor-range-row">
              <input
                type="range"
                min="0"
                max="0.99"
                step="0.01"
                className="editor-range-input"
                value={obj.orbitEccentricity || 0}
                onChange={(e) =>
                  handleUpdateObject(id, { orbitEccentricity: parseFloat(e.target.value) || 0 })
                }
              />
              <span className="editor-range-value">
                {obj.orbitEccentricity?.toFixed(2) || '0.00'}
              </span>
            </div>
          </div>
          <div>
            <label className="editor-sublabel">Orbital Rotation (Degrees)</label>
            <input
              type="number"
              step="any"
              className="editor-input"
              value={obj.orbitRotation || 0}
              onChange={(e) =>
                handleUpdateObject(id, { orbitRotation: parseFloat(e.target.value) || 0 })
              }
            />
          </div>
          {(obj.orbitEccentricity || 0) > 0 && (
            <div className="editor-apsis-summary">
              <span>
                Periapsis: {((obj.distanceOrbited || 0) * (1 - (obj.orbitEccentricity || 0))).toFixed(2)} AU
              </span>
              <span>
                Apoapsis: {((obj.distanceOrbited || 0) * (1 + (obj.orbitEccentricity || 0))).toFixed(2)} AU
              </span>
            </div>
          )}
        </div>
      </div>
    </CollapsibleSection>
  );
};
