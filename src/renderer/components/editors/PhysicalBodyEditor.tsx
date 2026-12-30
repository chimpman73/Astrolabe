import React from 'react';
import { CelestialObject, CelestialObjectType, IPhysicalBody } from '../../../types/astrolabe';
import { SizeClassEditor } from './common/SizeClassEditor';
import { CustomShapeSelector } from './common/CustomShapeSelector';
import { OrbitEditor } from './common/OrbitEditor';
import { LoreEditor } from './common/LoreEditor';
import { CollapsibleSection } from './common/CollapsibleSection';
import { ElementAffinitySelect } from './common/ElementAffinitySelect';
import { WorldShapeSelect } from './common/WorldShapeSelect';
import { FormRow } from './common/FormRow';

interface PhysicalBodyEditorProps {
  obj: IPhysicalBody;
  allObjects: CelestialObject[];
  handleUpdateObject: (id: string, updated: Partial<CelestialObject>) => void;
}

export const PhysicalBodyEditor: React.FC<PhysicalBodyEditorProps> = ({ obj, allObjects, handleUpdateObject }) => {
  const id = obj.id;

  return (
    <>
      <CollapsibleSection title="Classification & Appearance">

      <div className="editor-inline-row">
        <div className="editor-form-group editor-col">
          <label>Type</label>
          <select 
            className="editor-select"
            value={obj.type}
            onChange={e => {
              const newType = e.target.value as CelestialObjectType;
              const updates: Partial<CelestialObject> = { type: newType };
              if (newType === 'station') {
                if (!['ring', 'cylinder', 'ship', 'castle', 'skull'].includes(obj.worldShape || '')) {
                  updates.worldShape = 'ring';
                }
              } else if (newType === 'star') {
                updates.initialAngle = 0;
                updates.orbitalPeriodDays = 1;
                if (['ring', 'cylinder', 'ship', 'castle', 'skull'].includes(obj.worldShape || '')) {
                  updates.worldShape = 'sphere';
                }
              } else if (newType === 'living_world') {
                updates.branchLevels = obj.branchLevels ?? 2;
                updates.branchDensity = obj.branchDensity ?? 3;
                updates.hasLeaves = obj.hasLeaves ?? true;
                updates.branchBend = obj.branchBend ?? 0.5;
              } else {
                if (['ring', 'cylinder', 'ship', 'castle', 'skull'].includes(obj.worldShape || '')) {
                  updates.worldShape = 'sphere';
                }
              }
              handleUpdateObject(id, updates);
            }}
          >
            <option value="star">⭐ Star</option>
            <option value="planet">🌍 Planet</option>
            <option value="moon">🌕 Moon</option>
            <option value="asteroid">☄️ Asteroid</option>
            <option value="station">🏙️ Station</option>
            <option value="living_world">🌳 Living World</option>
          </select>
        </div>

        <ElementAffinitySelect
          value={obj.elementAffinity}
          onChange={(elementAffinity) => handleUpdateObject(id, { elementAffinity })}
          showIcon={true}
        />
      </div>

      <SizeClassEditor
        sizeClass={obj.sizeClass || 'D'}
        physicalSize={obj.physicalSize ?? 1000}
        sizeUnit={obj.sizeUnit || 'miles'}
        label={`Size Class & Size (${obj.sizeUnit || 'miles'})`}
        onChange={updated => handleUpdateObject(id, updated)}
        showValidation={true}
      />

      {obj.type !== 'living_world' && (
        <FormRow>
          <div className="editor-form-group editor-col">
            <label>World Shape</label>
            <WorldShapeSelect
              value={obj.worldShape}
              mode={obj.type === 'station' ? 'station' : 'world'}
              onChange={(worldShape) => handleUpdateObject(id, { worldShape })}
            />
          </div>

          {obj.worldShape === 'custom' && (
            <CustomShapeSelector
              customShapeName={obj.customShapeName ?? ''}
              shapeRotation={obj.shapeRotation ?? 0}
              onChange={updated => handleUpdateObject(id, updated)}
            />
          )}
        </FormRow>
      )}

      {obj.type === 'star' && (
        <div className="editor-form-group editor-accent-subsection">
          <label>Corona Size (x) & Alpha</label>
          <div style={{ display: 'flex', flexDirection: 'row', gap: '8px', width: '100%' }}>
            <input
              type="number"
              step="0.1"
              min="1.0"
              className="editor-input"
              style={{ flex: '1 1 0%', minWidth: 0 }}
              value={obj.coronaSize ?? 1.5}
              onChange={e => { const v = parseFloat(e.target.value); handleUpdateObject(id, { coronaSize: Number.isNaN(v) ? 1.5 : v }); }}
            />
            <input
              type="number"
              step="0.05"
              min="0.0"
              max="1.0"
              className="editor-input"
              style={{ flex: '1 1 0%', minWidth: 0 }}
              value={obj.coronaAlpha ?? 0.3}
              onChange={e => { const v = parseFloat(e.target.value); handleUpdateObject(id, { coronaAlpha: Number.isNaN(v) ? 0.3 : v }); }}
            />
          </div>
        </div>
      )}

      {obj.type === 'living_world' && (
        <div className="editor-stack-sm editor-accent-subsection">
          <div className="editor-inline-row">
            <div className="editor-form-group editor-col">
              <label>Branch Levels</label>
              <input
                type="number"
                step="1"
                min="1"
                max="6"
                className="editor-input"
                value={obj.branchLevels ?? 2}
                onChange={e => { const v = parseInt(e.target.value, 10); handleUpdateObject(id, { branchLevels: Number.isNaN(v) ? 2 : v }); }}
              />
            </div>
            <div className="editor-form-group editor-col">
              <label>Branch Density</label>
              <input
                type="number"
                step="1"
                min="1"
                max="10"
                className="editor-input"
                value={obj.branchDensity ?? 3}
                onChange={e => { const v = parseInt(e.target.value, 10); handleUpdateObject(id, { branchDensity: Number.isNaN(v) ? 3 : v }); }}
              />
            </div>
          </div>
          <div className="editor-inline-row editor-inline-row--end">
            <div className="editor-form-group editor-col">
              <label>Branch Bend</label>
              <input
                type="number"
                step="0.1"
                min="0.0"
                max="2.0"
                className="editor-input"
                value={obj.branchBend ?? 0.5}
                onChange={e => handleUpdateObject(id, { branchBend: parseFloat(e.target.value) || 0.0 })}
              />
            </div>
            <div className="editor-form-group editor-col editor-checkbox-col">
              <label className="editor-checkbox-label">
                <input
                  type="checkbox"
                  checked={obj.hasLeaves ?? true}
                  onChange={e => handleUpdateObject(id, { hasLeaves: e.target.checked })}
                />
                <span>Has Leaves</span>
              </label>
            </div>
          </div>
        </div>
      )}
      </CollapsibleSection>

      <OrbitEditor obj={obj} allObjects={allObjects} handleUpdateObject={handleUpdateObject} />

      <LoreEditor
        value={obj.description || ''}
        onChange={val => handleUpdateObject(id, { description: val })}
      />
    </>
  );
};
