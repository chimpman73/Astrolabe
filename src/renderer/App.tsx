import React, { useCallback, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { ChevronRight } from 'lucide-react';
import { useSystemStore } from './store/useSystemStore';
import { useAppBootstrap } from './hooks/useAppBootstrap';
import { HeaderBar } from './components/layout/HeaderBar';
import { ToastOverlay } from './components/layout/ToastOverlay';
import { WelcomeScreen } from './components/layout/WelcomeScreen';
import { BookmarkView } from './components/BookmarkView';
import { NavChartView } from './components/NavChartView';
import { SystemEditorPanel } from './components/SystemEditorPanel';
import { OpenSystemModal } from './components/OpenSystemModal';
import { SaveAsModal } from './components/SaveAsModal';
import { CustomShapeWizardModal } from './components/CustomShapeWizardModal';

const App: React.FC = () => {
  const {
    activeSphere,
    saveCurrentSphere,
    toastMessage,
    setToastMessage,
    viewMode,
    setViewMode,
    customShapeWizardOpen,
    customShapeWizardMode,
    setCustomShapeWizard,
  } = useSystemStore(
    useShallow((s) => ({
      activeSphere: s.activeSphere,
      saveCurrentSphere: s.saveCurrentSphere,
      toastMessage: s.toastMessage,
      setToastMessage: s.setToastMessage,
      viewMode: s.viewMode,
      setViewMode: s.setViewMode,
      customShapeWizardOpen: s.customShapeWizardOpen,
      customShapeWizardMode: s.customShapeWizardMode,
      setCustomShapeWizard: s.setCustomShapeWizard,
    }))
  );

  const [showOpenModal, setShowOpenModal] = useState(false);
  const [showSaveAsModal, setShowSaveAsModal] = useState(false);

  const [editorCollapsed, setEditorCollapsed] = useState(false);
  const [bookmarkCollapsed, setBookmarkCollapsed] = useState(false);
  const [systemNavCollapsed, setSystemNavCollapsed] = useState(false);

  const handleOpenModal = useCallback(() => setShowOpenModal(true), []);
  const handleSaveAsModal = useCallback(() => setShowSaveAsModal(true), []);

  const handleSaveClick = useCallback(async () => {
    const state = useSystemStore.getState();
    if (!state.activeSphere) return;
    try {
      const success = await saveCurrentSphere();
      if (success) {
        setToastMessage({ type: 'success', text: 'System successfully saved to local directory.' });
      } else {
        setToastMessage({ type: 'error', text: 'Failed to save configuration.' });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setToastMessage({ type: 'error', text: `Save error: ${msg}` });
    }
  }, [saveCurrentSphere, setToastMessage]);

  useAppBootstrap({
    onOpenModal: handleOpenModal,
    onSaveAsModal: handleSaveAsModal,
    onSaveFile: handleSaveClick,
  });

  const handleNewClick = () => {
    void useSystemStore.getState().createNewSphere();
  };

  return (
    <div className="app-container">
      <ToastOverlay toastMessage={toastMessage} />

      <HeaderBar
        activeSphere={activeSphere}
        viewMode={viewMode}
        onSetViewMode={setViewMode}
        onOpenClick={handleOpenModal}
        onNewClick={handleNewClick}
        onSaveClick={() => void handleSaveClick()}
        onSaveAsClick={handleSaveAsModal}
      />

      <div className="main-workspace">
        {activeSphere ? (
          <>
            {!editorCollapsed ? (
              <div className="editor-panel">
                <SystemEditorPanel onCollapse={() => setEditorCollapsed(true)} />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setEditorCollapsed(false)}
                className="collapsed-panel"
                title="Expand System Editor"
              >
                <span className="collapsed-panel-icon">
                  <ChevronRight size={14} />
                </span>
                <span className="vertical-text">System Editor</span>
              </button>
            )}

            {!bookmarkCollapsed ? (
              <div className="bookmark-panel">
                <BookmarkView onCollapse={() => setBookmarkCollapsed(true)} />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setBookmarkCollapsed(false)}
                className="collapsed-panel"
                title="Expand Bookmark"
              >
                <span className="collapsed-panel-icon">
                  <ChevronRight size={14} />
                </span>
                <span className="vertical-text">Bookmark</span>
              </button>
            )}

            {!systemNavCollapsed ? (
              <div className="navchart-panel">
                <NavChartView onCollapse={() => setSystemNavCollapsed(true)} />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSystemNavCollapsed(false)}
                className="collapsed-panel last"
                title="Expand Navigation Chart"
              >
                <span className="collapsed-panel-icon">
                  <ChevronRight size={14} />
                </span>
                <span className="vertical-text">Navigation Chart</span>
              </button>
            )}
          </>
        ) : (
          <WelcomeScreen />
        )}
      </div>

      {showOpenModal && <OpenSystemModal onClose={() => setShowOpenModal(false)} />}
      {showSaveAsModal && <SaveAsModal onClose={() => setShowSaveAsModal(false)} />}
      {customShapeWizardOpen && (
        <CustomShapeWizardModal
          initialMode={customShapeWizardMode}
          onClose={() => setCustomShapeWizard(false)}
        />
      )}
    </div>
  );
};

export default App;
