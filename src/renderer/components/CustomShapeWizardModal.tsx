import React from 'react';
import { Wand2 } from 'lucide-react';
import { Modal } from './common/Modal';
import { ConfirmModal } from './common/ConfirmModal';
import { SourceSelectionStep } from './shape-wizard/SourceSelectionStep';
import { ConfigureTraceStep } from './shape-wizard/ConfigureTraceStep';
import { PreviewSaveStep } from './shape-wizard/PreviewSaveStep';
import { ShapeLibraryStep } from './shape-wizard/ShapeLibraryStep';
import { useCustomShapeWizard } from '../hooks/useCustomShapeWizard';

interface CustomShapeWizardModalProps {
  onClose: () => void;
  initialMode?: 'create' | 'edit';
}

export const CustomShapeWizardModal: React.FC<CustomShapeWizardModalProps> = ({
  onClose,
  initialMode = 'create',
}) => {
  const {
    state,
    patch,
    pendingDeleteShape,
    setPendingDeleteShape,
    handleSelectImageFile,
    handleGenerateImage,
    handleTraceImage,
    handleSaveShape,
    handleEditShapeSelect,
    handleRedoTrace,
    confirmDeleteShape,
  } = useCustomShapeWizard(initialMode, onClose);

  return (
    <>
      <Modal
        title={state.step === 'edit-list' ? 'Custom Shape Library' : 'Custom Shape Wizard'}
        icon={<Wand2 size={18} className="wizard-header-icon" />}
        onClose={onClose}
        size="lg"
      >
        {state.step === 'source-selection' && (
          <SourceSelectionStep
            onSelectUpload={() => {
              patch({ sourceType: 'upload' });
              void handleSelectImageFile();
            }}
            onSelectPrompt={() => {
              patch({ sourceType: 'prompt', step: 'configure-generate' });
            }}
            onOpenLibrary={() => patch({ step: 'edit-list' })}
          />
        )}

        {state.step === 'configure-generate' && (
          <ConfigureTraceStep
            sourceType={state.sourceType}
            shapeName={state.shapeName}
            setShapeName={(shapeName) => patch({ shapeName })}
            imageBase64={state.imageBase64}
            sourceFilename={state.sourceFilename}
            prompt={state.prompt}
            setPrompt={(prompt) => patch({ prompt })}
            provider={state.provider}
            setProvider={(provider) => patch({ provider })}
            apiKey={state.apiKey}
            setApiKey={(apiKey) => patch({ apiKey })}
            saveApiKey={state.saveApiKey}
            setSaveApiKey={(saveApiKey) => patch({ saveApiKey })}
            isGeneratingImage={state.isGeneratingImage}
            onGenerateImage={() => void handleGenerateImage()}
            turdsize={state.turdsize}
            setTurdsize={(turdsize) => patch({ turdsize })}
            alphamax={state.alphamax}
            setAlphamax={(alphamax) => patch({ alphamax })}
            algorithm={state.algorithm}
            setAlgorithm={(algorithm) => patch({ algorithm })}
            isTracing={state.isTracing}
            onTraceImage={() => void handleTraceImage()}
            onBack={() => patch({ step: 'source-selection' })}
          />
        )}

        {state.step === 'preview-save' && state.tracedSvgContent && (
          <PreviewSaveStep
            tracedSvgContent={state.tracedSvgContent}
            tracedSkeletonData={state.tracedSkeletonData}
            selectedLOD={state.selectedLOD}
            setSelectedLOD={(selectedLOD) => patch({ selectedLOD })}
            isEditingExisting={Boolean(state.selectedShapeToEdit)}
            onBack={() => {
              if (state.selectedShapeToEdit) {
                patch({ selectedShapeToEdit: null, step: 'edit-list' });
              } else {
                patch({ step: 'configure-generate' });
              }
            }}
            onRedoTrace={handleRedoTrace}
            onCancel={onClose}
            onSave={() => void handleSaveShape()}
          />
        )}

        {state.step === 'edit-list' && (
          <ShapeLibraryStep
            availableShapes={state.availableShapes}
            onBack={() => patch({ step: 'source-selection' })}
            onEditShape={(name) => void handleEditShapeSelect(name)}
            onDeleteShape={(name) => setPendingDeleteShape(name)}
          />
        )}
      </Modal>

      {pendingDeleteShape && (
        <ConfirmModal
          title="Delete Custom Shape"
          message={`Are you sure you want to delete the custom shape "${pendingDeleteShape}"?`}
          confirmLabel="Delete"
          onConfirm={() => void confirmDeleteShape()}
          onCancel={() => setPendingDeleteShape(null)}
        />
      )}
    </>
  );
};
