import React, { useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Settings } from 'lucide-react';
import { useSystemStore } from '../store/useSystemStore';
import { getAllSystemObjects } from '../utils/orbitMath';
import {
  createDefaultGroup,
  createDefaultObject,
  normalizeObjectUpdate,
} from '../utils/celestialObjectFactory';
import { CelestialObject, CelestialObjectType } from '../../types/astrolabe';
import { SystemConfigEditor } from './editors/SystemConfigEditor';
import { PanelHeader } from './common/PanelHeader';
import { ConfirmModal } from './common/ConfirmModal';
import { AddObjectDropdown } from './editor-panel/AddObjectDropdown';
import { ObjectAccordionCard } from './editor-panel/ObjectAccordionCard';
import { useObjectListDragDrop } from '../hooks/useObjectListDragDrop';

interface SystemEditorPanelProps {
  onCollapse?: () => void;
}

export const SystemEditorPanel: React.FC<SystemEditorPanelProps> = ({ onCollapse }) => {
  const {
    activeSphere,
    updateActiveSphereMeta,
    updateCelestialObject,
    addCelestialObject,
    removeCelestialObject,
    reorderCelestialObject,
    setToastMessage,
    selectedObjectId,
    setSelectedObjectId,
  } = useSystemStore(
    useShallow((s) => ({
      activeSphere: s.activeSphere,
      updateActiveSphereMeta: s.updateActiveSphereMeta,
      updateCelestialObject: s.updateCelestialObject,
      addCelestialObject: s.addCelestialObject,
      removeCelestialObject: s.removeCelestialObject,
      reorderCelestialObject: s.reorderCelestialObject,
      setToastMessage: s.setToastMessage,
      selectedObjectId: s.selectedObjectId,
      setSelectedObjectId: s.setSelectedObjectId,
    }))
  );

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [isSystemConfigExpanded, setIsSystemConfigExpanded] = useState<boolean>(true);
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null);

  const allObjects = useMemo(
    () => (activeSphere ? getAllSystemObjects(activeSphere) : []),
    [activeSphere]
  );

  const renderOrder = useMemo(() => {
    const items: { obj: CelestialObject; isChild: boolean; parentExpanded: boolean }[] = [];
    const childrenByGroup = new Map<string, CelestialObject[]>();

    for (const obj of allObjects) {
      if (obj.groupId) {
        const list = childrenByGroup.get(obj.groupId) ?? [];
        list.push(obj);
        childrenByGroup.set(obj.groupId, list);
      }
    }

    for (const obj of allObjects) {
      if (!obj.groupId) {
        items.push({ obj, isChild: false, parentExpanded: true });
        if (obj.type === 'group') {
          const isGroupExpanded = expandedGroups[obj.id] === true;
          const children = childrenByGroup.get(obj.id) ?? [];
          for (const child of children) {
            items.push({ obj: child, isChild: true, parentExpanded: isGroupExpanded });
          }
        }
      }
    }

    return items;
  }, [allObjects, expandedGroups]);

  const {
    draggedId,
    dragOverId,
    getDropIndicator,
    handleDragStart,
    handleDragEnd,
    handleDragOver,
    handleDragLeave,
    handleDropOnItem,
    handleDropOnRoot,
  } = useObjectListDragDrop({
    allObjects,
    renderOrder,
    setSelectedObjectId,
    updateCelestialObject,
    reorderCelestialObject,
  });

  if (!activeSphere) {
    return (
      <div className="save-manager-empty">
        <PanelHeader
          title="System Editor"
          onCollapse={onCollapse}
          collapseTitle="Collapse Editor Panel"
        />
        <div className="save-manager-empty-content">
          <Settings size={48} strokeWidth={1} className="empty-state-icon" />
          <p className="empty-state-text">
            Please open an existing crystal system configuration file to enable form editing.
          </p>
        </div>
      </div>
    );
  }

  const handleUpdateObject = (id: string, updated: Partial<CelestialObject>) => {
    const current = allObjects.find((o) => o.id === id);
    updateCelestialObject(id, normalizeObjectUpdate(current, updated));
  };

  const handleAddObject = (type: CelestialObjectType) => {
    const newObj = createDefaultObject(type, allObjects.length);
    addCelestialObject(newObj);
    setSelectedObjectId(newObj.id || null);
    setToastMessage({ type: 'success', text: `Added new ${type} "${newObj.name}"` });
  };

  const handleAddGroup = () => {
    const existingGroupCount = allObjects.filter((o) => o.type === 'group').length;
    const newObj = createDefaultGroup(existingGroupCount);
    addCelestialObject(newObj);
    setSelectedObjectId(newObj.id || null);
    setToastMessage({ type: 'success', text: `Added new group "${newObj.name}"` });
  };

  const confirmDeleteObject = () => {
    if (!pendingDelete) return;
    const { id, name } = pendingDelete;

    allObjects.forEach((obj) => {
      if (obj.orbitedObjectName === name) {
        updateCelestialObject(obj.id, { orbitedObjectName: null });
      }
      if (obj.groupId === id) {
        updateCelestialObject(obj.id, { groupId: undefined });
      }
    });

    removeCelestialObject(id);
    setSelectedObjectId(null);
    setPendingDelete(null);
    setToastMessage({ type: 'success', text: `Deleted "${name}"` });
  };

  return (
    <div className="save-manager-container">
      <PanelHeader
        title="System Editor"
        onCollapse={onCollapse}
        collapseTitle="Collapse Editor Panel"
        actions={<span className="save-manager-sync-badge">LIVE SYNCED</span>}
      />

      <div className="save-manager-content">
        <SystemConfigEditor
          activeSphere={activeSphere}
          isSystemConfigExpanded={isSystemConfigExpanded}
          setIsSystemConfigExpanded={setIsSystemConfigExpanded}
          updateActiveSphereMeta={updateActiveSphereMeta}
        />

        <div className="save-manager-section-header">
          <h5 className="font-title section-subheading">Celestial Bodies</h5>
        </div>

        <AddObjectDropdown onAddObject={handleAddObject} onAddGroup={handleAddGroup} />

        <div className="save-manager-list">
          {renderOrder.map(({ obj, isChild, parentExpanded }, index) => {
            if (isChild && !parentExpanded) return null;
            const id = obj.id;
            const isExpanded =
              obj.type === 'group' ? expandedGroups[obj.id] === true : selectedObjectId === id;

            return (
              <ObjectAccordionCard
                key={`celestial-obj-${id}`}
                obj={obj}
                allObjects={allObjects}
                isChild={isChild}
                isExpanded={isExpanded}
                isDragging={draggedId === id}
                dropIndicator={getDropIndicator(id, index)}
                onToggleExpand={() => {
                  if (obj.type === 'group') {
                    setExpandedGroups((prev) => ({
                      ...prev,
                      [obj.id]: prev[obj.id] !== true,
                    }));
                  } else {
                    setSelectedObjectId(isExpanded ? null : id);
                  }
                }}
                onDragStart={(e) => handleDragStart(obj, e)}
                onDragEnd={handleDragEnd}
                onDragOver={(e) => handleDragOver(id, e)}
                onDragLeave={() => handleDragLeave(id)}
                onDrop={(e) => handleDropOnItem(obj, e)}
                onUpdate={handleUpdateObject}
                onDelete={(delId, delName) => setPendingDelete({ id: delId, name: delName })}
              />
            );
          })}

          <div
            className={`root-dropzone ${dragOverId === '-1' ? 'is-active' : ''}`}
            onDragOver={(e) => handleDragOver('-1', e)}
            onDragLeave={() => handleDragLeave('-1')}
            onDrop={handleDropOnRoot}
          >
            Drop here to move to Root level
          </div>
        </div>
      </div>

      {pendingDelete && (
        <ConfirmModal
          title="Delete Celestial Object"
          message={`Are you sure you want to delete "${pendingDelete.name}"?`}
          confirmLabel="Delete"
          onConfirm={confirmDeleteObject}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
};
