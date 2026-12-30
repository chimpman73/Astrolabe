import React, { useState, useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useSystemStore } from '../store/useSystemStore';
import { Modal } from './common/Modal';

interface SaveAsModalProps {
  onClose: () => void;
}

export const SaveAsModal: React.FC<SaveAsModalProps> = ({ onClose }) => {
  const { activeSphere, updateActiveSphereMeta, saveCurrentSphere, setToastMessage } = useSystemStore(
    useShallow((s) => ({
      activeSphere: s.activeSphere,
      updateActiveSphereMeta: s.updateActiveSphereMeta,
      saveCurrentSphere: s.saveCurrentSphere,
      setToastMessage: s.setToastMessage,
    }))
  );
  const [newSphereName, setNewSphereName] = useState('');

  useEffect(() => {
    if (activeSphere) {
      if (activeSphere.sphereName === 'Untitled System') {
        setNewSphereName('');
      } else {
        setNewSphereName(activeSphere.sphereName + ' (Copy)');
      }
    }
  }, [activeSphere]);

  const handleSaveAsSphere = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newSphereName.trim();
    if (!name || !activeSphere) return;
    const previousName = activeSphere.sphereName;
    try {
      updateActiveSphereMeta({ sphereName: name });
      const success = await saveCurrentSphere();
      if (success) {
        setToastMessage({ type: 'success', text: `Successfully saved as "${name}"!` });
        onClose();
      } else {
        updateActiveSphereMeta({ sphereName: previousName });
        setToastMessage({ type: 'error', text: 'Failed to save new configuration.' });
      }
    } catch (err: unknown) {
      updateActiveSphereMeta({ sphereName: previousName });
      const msg = err instanceof Error ? err.message : String(err);
      setToastMessage({ type: 'error', text: `Save As Error: ${msg}` });
    }
  };

  return (
    <Modal title="Save As..." onClose={onClose} size="sm">
      <form onSubmit={handleSaveAsSphere} className="modal-form">
        <div className="modal-section">
          <label htmlFor="save-as-sphere-name" className="modal-field-label">
            Sphere Name:
          </label>
          <input
            id="save-as-sphere-name"
            type="text"
            required
            value={newSphereName}
            onChange={(e) => setNewSphereName(e.target.value)}
            placeholder="e.g. Realmspace"
            className="modal-text-input scroll-border"
            autoFocus
          />
        </div>
        <div className="modal-form-actions">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" className="btn-primary-gold">
            Save
          </button>
        </div>
      </form>
    </Modal>
  );
};
