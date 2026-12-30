import React from 'react';
import { ChevronDown, ChevronUp, Eye, EyeOff, Trash2 } from 'lucide-react';
import {
  CelestialObject,
  IConstellation,
  IGroup,
  IMapOverlay,
  IPhenomenon,
  IPhysicalBody,
} from '../../../types/astrolabe';
import { ObjectIcon } from '../ObjectIcon';
import { PhysicalBodyEditor } from '../editors/PhysicalBodyEditor';
import { PhenomenonEditor } from '../editors/PhenomenonEditor';
import { ConstellationEditor } from '../editors/ConstellationEditor';
import { MapOverlayEditor } from '../editors/MapOverlayEditor';
import { GroupEditor } from '../editors/GroupEditor';

const PHYSICAL_TYPES = new Set([
  'star',
  'planet',
  'moon',
  'asteroid',
  'station',
  'custom',
  'living_world',
]);

interface ObjectAccordionCardProps {
  obj: CelestialObject;
  allObjects: CelestialObject[];
  isChild: boolean;
  isExpanded: boolean;
  isDragging: boolean;
  dropIndicator: 'none' | 'above' | 'below';
  onToggleExpand: () => void;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  onUpdate: (id: string, updated: Partial<CelestialObject>) => void;
  onDelete: (id: string, name: string) => void;
}

export const ObjectAccordionCard: React.FC<ObjectAccordionCardProps> = ({
  obj,
  allObjects,
  isChild,
  isExpanded,
  isDragging,
  dropIndicator,
  onToggleExpand,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDragLeave,
  onDrop,
  onUpdate,
  onDelete,
}) => {
  const id = obj.id;
  const showShellBoundaryToggle =
    obj.type !== 'group' &&
    obj.type !== 'note' &&
    obj.type !== 'legend' &&
    obj.type !== 'constellation';

  const cardClassNames = [
    'editor-card',
    isChild ? 'editor-card--child' : '',
    isDragging ? 'editor-card--dragging' : '',
    dropIndicator === 'above' ? 'editor-card--drop-above' : '',
    dropIndicator === 'below' ? 'editor-card--drop-below' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={cardClassNames}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <div
        onClick={onToggleExpand}
        className="editor-card-header"
        draggable
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
      >
        <div className={`editor-card-title ${obj.isHidden ? 'is-hidden-obj' : ''}`}>
          <ObjectIcon type={obj.type} />
          <span className="editor-card-name">{obj.name}</span>
          <span className="editor-card-type-label">({obj.type})</span>
        </div>

        <div className="editor-card-actions" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => onUpdate(id, { isHidden: !obj.isHidden })}
            className="editor-card-delete-btn"
            title={obj.isHidden ? `Show ${obj.name}` : `Hide ${obj.name}`}
          >
            {obj.isHidden ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
          <button
            type="button"
            onClick={() => onDelete(id, obj.name)}
            className="editor-card-delete-btn"
            title={`Delete ${obj.name}`}
          >
            <Trash2 size={14} />
          </button>
          <div className="editor-card-chevron">
            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="editor-card-body">
          <div className="editor-flags-row">
            {showShellBoundaryToggle && (
              <label htmlFor={`boundary-check-${id}`} className="editor-flag-label">
                <input
                  type="checkbox"
                  id={`boundary-check-${id}`}
                  checked={obj.affectsShellBoundary ?? true}
                  onChange={(e) => onUpdate(id, { affectsShellBoundary: e.target.checked })}
                />
                ⛶ Affects Shell Boundary
              </label>
            )}

            <label
              htmlFor={`dm-only-check-${id}`}
              className={`editor-flag-label ${showShellBoundaryToggle ? 'editor-flag-label--divided' : ''}`}
              title="If checked, this object is hidden from Player views."
            >
              <input
                type="checkbox"
                id={`dm-only-check-${id}`}
                checked={obj.isDMOnly ?? false}
                onChange={(e) => onUpdate(id, { isDMOnly: e.target.checked })}
              />
              👁️ DM Only
            </label>
          </div>

          <div className="editor-form-group">
            <label htmlFor={`obj-name-${id}`}>Name</label>
            <input
              id={`obj-name-${id}`}
              type="text"
              className="editor-input"
              value={obj.name}
              onChange={(e) => onUpdate(id, { name: e.target.value })}
            />
          </div>

          {PHYSICAL_TYPES.has(obj.type) && (
            <PhysicalBodyEditor
              obj={obj as IPhysicalBody}
              allObjects={allObjects}
              handleUpdateObject={onUpdate}
            />
          )}
          {obj.type === 'cloud' && (
            <PhenomenonEditor
              obj={obj as IPhenomenon}
              allObjects={allObjects}
              handleUpdateObject={onUpdate}
            />
          )}
          {obj.type === 'constellation' && (
            <ConstellationEditor
              obj={obj as IConstellation}
              allObjects={allObjects}
              handleUpdateObject={onUpdate}
            />
          )}
          {(obj.type === 'note' || obj.type === 'legend') && (
            <MapOverlayEditor obj={obj as IMapOverlay} handleUpdateObject={onUpdate} />
          )}
          {obj.type === 'group' && (
            <GroupEditor
              obj={obj as IGroup}
              allObjects={allObjects}
              handleUpdateObject={onUpdate}
            />
          )}
        </div>
      )}
    </div>
  );
};
