import React from 'react';
import { Compass, ChevronUp, ChevronDown } from 'lucide-react';
import { CrystalSphere } from '../../../types/astrolabe';

interface SystemConfigEditorProps {
  activeSphere: CrystalSphere;
  isSystemConfigExpanded: boolean;
  setIsSystemConfigExpanded: (val: boolean) => void;
  updateActiveSphereMeta: (updated: Partial<CrystalSphere>) => void;
}

export const SystemConfigEditor: React.FC<SystemConfigEditorProps> = ({
  activeSphere,
  isSystemConfigExpanded,
  setIsSystemConfigExpanded,
  updateActiveSphereMeta
}) => {
  return (
    <div className="editor-card editor-card--system-config">
      <div 
        onClick={() => setIsSystemConfigExpanded(!isSystemConfigExpanded)}
        className="editor-card-header"
        style={{ cursor: 'pointer' }}
      >
        <div className="editor-card-title">
          <Compass size={14} className="editor-accent-icon" />
          <span className="editor-card-name">System Config</span>
        </div>
        
        <div className="editor-card-actions" onClick={e => e.stopPropagation()}>
          <div className="editor-card-chevron">
            {isSystemConfigExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </div>
        </div>
      </div>

      {isSystemConfigExpanded && (
        <div className="editor-card-body">
          <div className="editor-form-group">
            <label>Sphere Name</label>
            <input 
              type="text" 
              className="editor-input"
              value={activeSphere.sphereName} 
              onChange={e => updateActiveSphereMeta({ sphereName: e.target.value })}
            />
          </div>

          <div className="editor-form-group">
            <label>System Time</label>
            <div style={{ display: 'flex', gap: '4px' }}>
              <input
                type="text"
                className="editor-input"
                style={{ flex: 1, minWidth: '40px' }}
                placeholder="Epoch"
                value={activeSphere.epoch || ''}
                onChange={e => updateActiveSphereMeta({ epoch: e.target.value })}
              />
              <input
                type="number"
                className="editor-input"
                style={{ flex: 1, minWidth: '60px' }}
                placeholder="Year"
                value={activeSphere.campaignYear ?? ''}
                onChange={e => {
                  const yr = parseInt(e.target.value, 10);
                  if (!isNaN(yr)) {
                    updateActiveSphereMeta({ campaignYear: yr });
                  }
                }}
              />
              <input
                type="number"
                min="1"
                max="365"
                className="editor-input"
                style={{ flex: 1, minWidth: '50px' }}
                placeholder="Day"
                value={activeSphere.campaignDay ?? ''}
                onChange={e => {
                  let dy = parseInt(e.target.value, 10);
                  if (!isNaN(dy)) {
                    updateActiveSphereMeta({ campaignDay: dy });
                  }
                }}
              />
            </div>
          </div>

          <div className="editor-form-group" style={{ alignItems: 'flex-start' }}>
            <label style={{ marginBottom: '8px' }}>Shell Boundary</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px' }}>
                <input 
                  type="radio" 
                  name="shellBoundaryType"
                  checked={(!activeSphere.shellBoundaryType || activeSphere.shellBoundaryType === 'double')}
                  onChange={() => updateActiveSphereMeta({ shellBoundaryType: 'double' })}
                />
                Double (Max x2)
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px' }}>
                <input 
                  type="radio" 
                  name="shellBoundaryType"
                  checked={(activeSphere.shellBoundaryType === 'custom' || activeSphere.shellBoundaryType === 'relativeMargin')}
                  onChange={() => updateActiveSphereMeta({ shellBoundaryType: 'custom' })}
                />
                Custom Margin
              </label>
              {(activeSphere.shellBoundaryType === 'custom' || activeSphere.shellBoundaryType === 'relativeMargin') && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingLeft: '24px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>Max x</span>
                  <input
                    type="number"
                    step="0.1"
                    min="1.0"
                    className="editor-input"
                    style={{ width: '80px' }}
                    value={activeSphere.shellCustomScale ?? 1.2}
                    onChange={e => {
                  const v = parseFloat(e.target.value);
                  updateActiveSphereMeta({ shellCustomScale: Number.isNaN(v) ? 1.2 : v });
                }}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="editor-form-group">
            <label>Orbital Line Strength (x)</label>
            <div className="editor-range-row">
              <input 
                type="range"
                min="0.1"
                max="5.0"
                step="0.1"
                className="editor-range-input"
                value={activeSphere.orbitalDrawStrength ?? 1.0}
                onChange={e => {
                  const v = parseFloat(e.target.value);
                  updateActiveSphereMeta({ orbitalDrawStrength: Number.isNaN(v) ? 1.0 : v });
                }}
              />
              <span className="editor-range-value">{(activeSphere.orbitalDrawStrength ?? 1.0).toFixed(1)}</span>
            </div>
          </div>

          <div className="editor-form-group">
            <label>Planet Base Size Offset (px)</label>
            <div className="editor-range-row">
              <input 
                type="number"
                step="1"
                className="editor-input editor-input--centered editor-col"
                value={activeSphere.navChartPlanetSizeOffset ?? 0}
                onChange={e => {
                  const val = parseInt(e.target.value, 10);
                  updateActiveSphereMeta({ navChartPlanetSizeOffset: isNaN(val) ? 0 : val });
                }}
              />
            </div>
          </div>
          <div className="editor-form-group">
            <label>Title Strike Outline</label>
            <label className="editor-checkbox-label editor-checkbox-label--spaced">
              <input
                type="checkbox"
                checked={activeSphere.navTitleStrike ?? false}
                onChange={e => updateActiveSphereMeta({ navTitleStrike: e.target.checked })}
                className="editor-checkbox"
              />
              <span className="editor-checkbox-hint">
                Add outline to planet names for better legibility on the map.
              </span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
