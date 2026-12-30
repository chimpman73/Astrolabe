import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Folder, Plus } from 'lucide-react';
import { CelestialObjectType } from '../../../types/astrolabe';
import { ObjectIcon } from '../ObjectIcon';

interface AddObjectDropdownProps {
  onAddObject: (type: CelestialObjectType) => void;
  onAddGroup: () => void;
}

export const AddObjectDropdown: React.FC<AddObjectDropdownProps> = ({
  onAddObject,
  onAddGroup,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const selectType = (type: CelestialObjectType) => {
    onAddObject(type);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="add-object-dropdown">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="add-body-btn add-object-trigger"
      >
        <Plus size={14} /> Add Object <ChevronDown size={14} />
      </button>

      {isOpen && (
        <div className="add-object-menu">
          <button type="button" className="add-object-item" onClick={() => selectType('planet')}>
            <ObjectIcon type="planet" size={16} /> Physical Body
          </button>
          <button type="button" className="add-object-item" onClick={() => selectType('cloud')}>
            <ObjectIcon type="cloud" size={16} /> Phenomenon
          </button>
          <button type="button" className="add-object-item" onClick={() => selectType('constellation')}>
            <ObjectIcon type="constellation" size={16} /> Constellation
          </button>
          <button type="button" className="add-object-item" onClick={() => selectType('note')}>
            <ObjectIcon type="note" size={16} /> Map Overlay
          </button>
          <div className="add-object-divider" />
          <button
            type="button"
            className="add-object-item"
            onClick={() => {
              onAddGroup();
              setIsOpen(false);
            }}
          >
            <Folder size={14} /> Group
          </button>
        </div>
      )}
    </div>
  );
};
