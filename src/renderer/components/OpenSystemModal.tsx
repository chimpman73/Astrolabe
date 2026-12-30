import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useSystemStore } from '../store/useSystemStore';
import { FileJson } from 'lucide-react';
import { Modal } from './common/Modal';

interface OpenSystemModalProps {
  onClose: () => void;
}

export const OpenSystemModal: React.FC<OpenSystemModalProps> = ({ onClose }) => {
  const {
    activeSphere,
    savesList,
    saveDirectory,
    loadSphere,
    setSaveDirectory,
    setToastMessage,
  } = useSystemStore(
    useShallow((s) => ({
      activeSphere: s.activeSphere,
      savesList: s.savesList,
      saveDirectory: s.saveDirectory,
      loadSphere: s.loadSphere,
      setSaveDirectory: s.setSaveDirectory,
      setToastMessage: s.setToastMessage,
    }))
  );

  const handleSelectDirectory = async () => {
    if (!window.astrolabeAPI) return;
    try {
      const res = await window.astrolabeAPI.selectSaveDirectory();
      if (res.success && res.data) {
        await setSaveDirectory(res.data);
      } else if (!res.success && res.error && res.code !== 'ERR_USER_CANCELED') {
        setToastMessage({ type: 'error', text: res.error || 'Failed to select directory' });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setToastMessage({ type: 'error', text: msg || 'Error selecting directory' });
    }
  };

  return (
    <Modal
      title="Open Crystal Sphere System"
      onClose={onClose}
      size="md"
      footer={
        <button type="button" onClick={onClose} className="btn-secondary">
          Close
        </button>
      }
    >
      <div className="modal-section">
        <span className="modal-field-label">Active Directory:</span>
        <div className="modal-dir-bar">
          <span className="modal-dir-path">{saveDirectory || 'No directory selected'}</span>
          <button type="button" onClick={handleSelectDirectory} className="btn-subtle-sm">
            Change
          </button>
        </div>
      </div>

      <div className="modal-file-list">
        {savesList.length === 0 ? (
          <div className="modal-empty-state">
            No compatible CrystalSphere .json configuration files found in this save directory.
          </div>
        ) : (
          savesList.map((file) => {
            const isActive = activeSphere?.sphereName === file.sphereName;
            return (
              <button
                type="button"
                key={file.filename}
                onClick={() => {
                  loadSphere(file.fullPath);
                  onClose();
                }}
                className={`modal-file-item ${isActive ? 'is-active' : ''}`}
              >
                <FileJson size={18} className="modal-file-icon" />
                <div className="modal-file-meta">
                  <div className="modal-file-title">{file.sphereName}</div>
                  <div className="modal-file-name">{file.filename}</div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </Modal>
  );
};
