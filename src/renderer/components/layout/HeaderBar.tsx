import React from 'react';
import { Compass, HelpCircle } from 'lucide-react';
import { CrystalSphere } from '../../../types/astrolabe';

interface HeaderBarProps {
  activeSphere: CrystalSphere | null;
  viewMode: 'PC' | 'DM';
  onSetViewMode: (mode: 'PC' | 'DM') => void;
  onOpenClick: () => void;
  onNewClick: () => void;
  onSaveClick: () => void;
  onSaveAsClick: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  activeSphere,
  viewMode,
  onSetViewMode,
  onOpenClick,
  onNewClick,
  onSaveClick,
  onSaveAsClick,
}) => {
  return (
    <header className="header-bar">
      <div className="header-left">
        <div className="header-brand">
          <Compass size={20} strokeWidth={1.5} />
          <h1 className="font-title header-brand-title">ASTROLABE</h1>
        </div>

        <div className="header-actions">
          <button
            type="button"
            onClick={onOpenClick}
            className="header-btn"
            title="Open system configuration picker"
          >
            Open System
          </button>
          <button
            type="button"
            onClick={onNewClick}
            className="header-btn"
            title="Create a new Crystal Sphere"
          >
            New
          </button>
          <button
            type="button"
            onClick={onSaveClick}
            disabled={!activeSphere || activeSphere.sphereName === 'Untitled System'}
            className="header-btn"
            title="Save changes to active file"
          >
            Save
          </button>
          <button
            type="button"
            onClick={onSaveAsClick}
            disabled={!activeSphere}
            className="header-btn"
            title="Save as a new Crystal Sphere"
          >
            Save As
          </button>

          <div className="view-mode-toggle">
            <button
              type="button"
              onClick={() => onSetViewMode('PC')}
              className={`view-mode-btn ${viewMode === 'PC' ? 'is-active' : ''}`}
              title="PC View: Hides DM-only objects"
            >
              PC VIEW
            </button>
            <button
              type="button"
              onClick={() => onSetViewMode('DM')}
              className={`view-mode-btn view-mode-btn--right ${viewMode === 'DM' ? 'is-active' : ''}`}
              title="DM View: Shows all objects"
            >
              DM VIEW
            </button>
          </div>
        </div>
      </div>

      <div className="header-right">
        <span>D&amp;D Spelljammer Directory Map View</span>
        <HelpCircle size={16} />
      </div>
    </header>
  );
};
