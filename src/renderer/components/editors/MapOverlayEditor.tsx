import React from 'react';
import { CelestialObject, CelestialObjectType, IMapOverlay } from '../../../types/astrolabe';
import { CollapsibleSection } from './common/CollapsibleSection';

interface MapOverlayEditorProps {
  obj: IMapOverlay;
  handleUpdateObject: (id: string, updated: Partial<CelestialObject>) => void;
}

export const MapOverlayEditor: React.FC<MapOverlayEditorProps> = ({ obj, handleUpdateObject }) => {
  const id = obj.id;

  return (
    <>
      <CollapsibleSection title="Type & Configuration">

      <div className="editor-form-group">
        <label>Type</label>
        <select 
          className="editor-select"
          value={obj.type}
          onChange={e => handleUpdateObject(id, { type: e.target.value as CelestialObjectType })}
        >
          <option value="note">📝 Map Note</option>
          <option value="legend">🗺️ Legend</option>
        </select>
      </div>

      {obj.type === 'note' && (
        <div className="editor-form-group">
          <label>Note Text</label>
          <textarea 
            className="editor-textarea"
            value={obj.description || ''}
            onChange={e => handleUpdateObject(id, { description: e.target.value })}
            placeholder="Enter map note text here..."
          />
        </div>
      )}

      {obj.type === 'legend' && (
        <div className="editor-form-group">
          <label>Legend Type & Mode</label>
          <div style={{ display: 'flex', flexDirection: 'row', gap: '8px', width: '100%' }}>
            <select
              className="editor-select"
              style={{ flex: '1 1 0%', minWidth: 0 }}
              value={obj.legendType || 'PlanetType'}
              onChange={e => handleUpdateObject(id, { legendType: e.target.value as any })}
              title="Legend Type"
            >
              <option value="PlanetType">Planet Type</option>
              <option value="OrbitType">Orbit Type</option>
              <option value="ElementalAffinity">Elemental Affinity</option>
            </select>
            <select
              className="editor-select"
              style={{ flex: '1 1 0%', minWidth: 0 }}
              value={obj.legendMode || 'partial'}
              onChange={e => handleUpdateObject(id, { legendMode: e.target.value as any })}
              title="Legend Mode"
            >
              <option value="full">Full (All Icons)</option>
              <option value="partial">Partial (Present in System)</option>
            </select>
          </div>
        </div>
      )}      </CollapsibleSection>

      <CollapsibleSection title="Placement & Layout">

      <div className="editor-form-group">
        <label>Distance from Center (AU) & Angle (Deg)</label>
        <div style={{ display: 'flex', flexDirection: 'row', gap: '8px', width: '100%' }}>
          <input
            type="number"
            step="0.1"
            min="0"
            className="editor-input"
            style={{ flex: '1 1 0%', minWidth: 0 }}
            value={obj.type === 'note' ? (obj.noteDistanceAU ?? 0) : (obj.legendDistanceAU ?? 0)}
            onChange={e => handleUpdateObject(id, obj.type === 'note' ? { noteDistanceAU: parseFloat(e.target.value) || 0 } : { legendDistanceAU: parseFloat(e.target.value) || 0 })}
            title="Distance from Center (AU)"
          />
          <input
            type="number"
            step="1"
            min="0"
            max="360"
            className="editor-input"
            style={{ flex: '1 1 0%', minWidth: 0 }}
            value={obj.type === 'note' ? (obj.noteAngle ?? 0) : (obj.legendAngle ?? 0)}
            onChange={e => handleUpdateObject(id, obj.type === 'note' ? { noteAngle: parseFloat(e.target.value) || 0 } : { legendAngle: parseFloat(e.target.value) || 0 })}
            title="Angle (Degrees)"
          />
        </div>
      </div>

      {obj.type === 'note' && (
        <div className="editor-form-group">
          <label>Rotation, Max Width, & Max Height</label>
          <div style={{ display: 'flex', flexDirection: 'row', gap: '8px', width: '100%' }}>
            <input
              type="number"
              step="1"
              min="-360"
              max="360"
              className="editor-input"
              style={{ flex: '1 1 0%', minWidth: 0 }}
              value={obj.noteRotation ?? 0}
              onChange={e => handleUpdateObject(id, { noteRotation: parseFloat(e.target.value) || 0 })}
              title="Rotation (Degrees)"
            />
            <input
              type="number"
              step="10"
              min="50"
              max="2000"
              className="editor-input"
              style={{ flex: '1 1 0%', minWidth: 0 }}
              value={obj.noteMaxWidth ?? 120}
              onChange={e => { const v = parseInt(e.target.value, 10); handleUpdateObject(id, { noteMaxWidth: Number.isNaN(v) ? 120 : v }); }}
              title="Max Width (px)"
            />
            <input
              type="number"
              step="10"
              min="50"
              max="2000"
              className="editor-input"
              style={{ flex: '1 1 0%', minWidth: 0 }}
              value={obj.noteMaxHeight ?? 60}
              onChange={e => { const v = parseInt(e.target.value, 10); handleUpdateObject(id, { noteMaxHeight: Number.isNaN(v) ? 60 : v }); }}
              title="Max Height (px)"
            />
          </div>
        </div>
      )}

      {obj.type === 'legend' && (
        <div className="editor-form-group">
          <label>Scale Multiplier</label>
          <input
            type="number"
            step="0.01"
            min="0.001"
            max="10.0"
            className="editor-input"
            value={obj.legendScale ?? 1.0}
            onChange={e => {
              const val = parseFloat(e.target.value);
              handleUpdateObject(id, { legendScale: isNaN(val) ? 0 : val });
            }}
          />
        </div>
      )}      </CollapsibleSection>

      <CollapsibleSection title="Typography">

      <div className="editor-form-group">
        <label>Font Family & Size (px)</label>
        <div style={{ display: 'flex', flexDirection: 'row', gap: '8px', width: '100%' }}>
          <select
            className="editor-select"
            style={{ flex: '2 1 0%', minWidth: 0 }}
            value={obj.type === 'note' ? (obj.noteFontFamily || 'Elan') : (obj.legendFontFamily || 'Elan')}
            onChange={e => handleUpdateObject(id, obj.type === 'note' ? { noteFontFamily: e.target.value } : { legendFontFamily: e.target.value })}
            title="Font Family"
          >
            {[
              'Elan', 'Mephisto', 'Cinzel', 'Architects Daughter', 'Caveat',
              'Kalam', 'Homemade Apple', 'Reenie Beanie', 'Shadows Into Light',
              'Sacramento', 'Marck Script', 'Mr Dafoe', 'Herr Von Muellerhoff',
              'IM Fell English', 'UnifrakturMaguntia', 'MedievalSharp', 'Pirata One',
              'Grenze Gotisch'
            ].map(font => (
              <option key={font} value={font}>{font}</option>
            ))}
          </select>
          <input
            type="number"
            step="1"
            min="8"
            max="144"
            className="editor-input"
            style={{ flex: '1 1 0%', minWidth: 0 }}
            value={obj.type === 'note' ? (obj.noteFontSize ?? 16) : (obj.legendFontSize ?? 16)}
            onChange={e => { const v = parseInt(e.target.value, 10); const size = Number.isNaN(v) ? 16 : v; handleUpdateObject(id, obj.type === 'note' ? { noteFontSize: size } : { legendFontSize: size }); }}
            title="Font Size (px)"
          />
        </div>
      </div>
      </CollapsibleSection>
    </>
  );
};
