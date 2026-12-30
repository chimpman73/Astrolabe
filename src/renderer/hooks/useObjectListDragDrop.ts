import { useState } from 'react';
import { CelestialObject } from '../../types/astrolabe';

interface UseObjectListDragDropParams {
  allObjects: CelestialObject[];
  renderOrder: { obj: CelestialObject; isChild: boolean; parentExpanded: boolean }[];
  setSelectedObjectId: (id: string | null) => void;
  updateCelestialObject: (id: string, updated: Partial<CelestialObject>) => void;
  reorderCelestialObject: (draggedId: string, targetId: string) => void;
}

export function useObjectListDragDrop({
  allObjects,
  renderOrder,
  setSelectedObjectId,
  updateCelestialObject,
  reorderCelestialObject,
}: UseObjectListDragDropParams) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const draggedIndex = draggedId
    ? renderOrder.findIndex((item) => item.obj.id === draggedId)
    : -1;

  const getDropIndicator = (id: string, index: number): 'none' | 'above' | 'below' => {
    if (dragOverId !== id) return 'none';
    return draggedIndex !== -1 && draggedIndex < index ? 'below' : 'above';
  };

  const handleDragStart = (obj: CelestialObject, e: React.DragEvent) => {
    if (obj.type !== 'group') setSelectedObjectId(null);
    setDraggedId(obj.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverId(null);
  };

  const handleDragOver = (id: string, e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverId !== id) setDragOverId(id);
  };

  const handleDragLeave = (id: string) => {
    if (dragOverId === id) setDragOverId(null);
  };

  const handleDropOnItem = (targetObj: CelestialObject, e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (draggedId !== null && draggedId !== targetObj.id) {
      const draggedObj = allObjects.find((o) => o.id === draggedId);
      if (draggedObj) {
        if (draggedObj.type === 'group') {
          updateCelestialObject(draggedId, { groupId: undefined });
        } else if (targetObj.type === 'group') {
          updateCelestialObject(draggedId, { groupId: targetObj.id });
        } else {
          updateCelestialObject(draggedId, { groupId: targetObj.groupId || undefined });
          reorderCelestialObject(draggedId, targetObj.id);
        }
      }
    }
    setDraggedId(null);
    setDragOverId(null);
  };

  const handleDropOnRoot = (e: React.DragEvent) => {
    e.preventDefault();
    if (draggedId !== null) {
      updateCelestialObject(draggedId, { groupId: undefined });
    }
    setDraggedId(null);
    setDragOverId(null);
  };

  return {
    draggedId,
    dragOverId,
    getDropIndicator,
    handleDragStart,
    handleDragEnd,
    handleDragOver,
    handleDragLeave,
    handleDropOnItem,
    handleDropOnRoot,
  };
}
