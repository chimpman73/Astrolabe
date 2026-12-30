import React from 'react';
import { CelestialObject, CelestialObjectType, IPhenomenon } from '../../../types/astrolabe';
import { SizeClassEditor } from './common/SizeClassEditor';
import { CustomShapeSelector } from './common/CustomShapeSelector';
import { OrbitEditor } from './common/OrbitEditor';
import { LoreEditor } from './common/LoreEditor';
import { CollapsibleSection } from './common/CollapsibleSection';
import { ElementAffinitySelect } from './common/ElementAffinitySelect';
import { WorldShapeSelect } from './common/WorldShapeSelect';
import { FormRow } from './common/FormRow';

interface PhenomenonEditorProps {
  obj: IPhenomenon;
  allObjects: CelestialObject[];
  handleUpdateObject: (id: string, updated: Partial<CelestialObject>) => void;
}

export const PhenomenonEditor: React.FC<PhenomenonEditorProps> = ({ obj, allObjects, handleUpdateObject }) => {
  const id = obj.id;

  return (
    <>
      <CollapsibleSection title="Classification & Appearance">

      <FormRow>
        <div className="editor-form-group editor-col">
          <label>Type</label>
          <select 
            className="editor-select"
            value={obj.type}
            onChange={e => handleUpdateObject(id, { type: e.target.value as CelestialObjectType })}
          >
            <option value="cloud">☁️ Cloud</option>
          </select>
        </div>

        <ElementAffinitySelect
          value={obj.elementAffinity}
          onChange={(elementAffinity) => handleUpdateObject(id, { elementAffinity })}
        />
      </FormRow>

      <SizeClassEditor
        sizeClass={obj.sizeClass || 'D'}
        physicalSize={obj.physicalSize ?? 1000}
        sizeUnit={obj.sizeUnit || 'miles'}
        label={`Size Class & Size (${obj.sizeUnit || 'miles'})`}
        onChange={updated => handleUpdateObject(id, updated)}
        showValidation={true}
      />



      <div className="editor-form-group">
        <label>Transparency & Cloudiness</label>
        <div style={{ display: 'flex', flexDirection: 'row', gap: '8px', width: '100%' }}>
          <input
            type="number"
            step="0.05"
            min="0"
            max="1"
            className="editor-input"
            style={{ flex: '1 1 0%', minWidth: 0 }}
            value={obj.cloudTransparency ?? 0.45}
            onChange={e => handleUpdateObject(id, { cloudTransparency: parseFloat(e.target.value) || 0 })}
            title="Transparency (0-1)"
          />
          <input
            type="number"
            step="0.05"
            min="0"
            max="1"
            className="editor-input"
            style={{ flex: '1 1 0%', minWidth: 0 }}
            value={obj.cloudiness ?? 0.5}
            onChange={e => handleUpdateObject(id, { cloudiness: parseFloat(e.target.value) || 0 })}
            title="Cloudiness (0-1)"
          />
        </div>
      </div>

      <div className="editor-form-group">
        <label>Internal Shape & Density</label>
        <FormRow>
          <div className="editor-col">
            <WorldShapeSelect
              value={obj.cloudObjectShape}
              onChange={(cloudObjectShape) => handleUpdateObject(id, { cloudObjectShape })}
              title="Internal Shape"
            />
          </div>
          <input
            type="number"
            step="1"
            min="0"
            className="editor-input editor-col"
            value={obj.cloudObjectDensity ?? 0}
            onChange={e => handleUpdateObject(id, { cloudObjectDensity: parseInt(e.target.value, 10) || 0 })}
            title="Internal Density"
          />
        </FormRow>
      </div>

      {obj.cloudObjectShape === 'custom' && (
        <div className="editor-form-group editor-accent-subsection">
          <CustomShapeSelector
            customShapeName={obj.cloudObjectCustomShapeName ?? ''}
            shapeRotation={obj.cloudObjectShapeRotation ?? 0}
            label="Custom Shape & Rotation (Deg)"
            onChange={updated => handleUpdateObject(id, {
              cloudObjectCustomShapeName: updated.customShapeName,
              cloudObjectShapeRotation: updated.shapeRotation,
            })}
          />
        </div>
      )}

      <SizeClassEditor
        sizeClass={obj.cloudObjectSizeClass || 'A'}
        physicalSize={obj.cloudObjectPhysicalSize ?? 5}
        label="Internal Size Class & Size (miles)"
        onChange={updated => handleUpdateObject(id, {
          cloudObjectSizeClass: updated.sizeClass,
          cloudObjectPhysicalSize: updated.physicalSize,
        })}
        showValidation={false}
      />

      <div className="editor-form-group" style={{ marginTop: '0.5rem' }}>
        <label>Arc Width (Degrees)</label>
        <input
          type="number"
          step="1"
          min="1"
          max="359"
          className="editor-input"
          value={obj.arcDegrees ?? 30}
          onChange={e => { const v = parseFloat(e.target.value); handleUpdateObject(id, { arcDegrees: Number.isNaN(v) ? 30 : v }); }}
        />
      </div>

      </CollapsibleSection>

      <OrbitEditor obj={obj} allObjects={allObjects} handleUpdateObject={handleUpdateObject} />

      <LoreEditor
        value={obj.description || ''}
        onChange={val => handleUpdateObject(id, { description: val })}
      />
    </>
  );
};
