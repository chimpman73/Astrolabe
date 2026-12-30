import { useEffect, useReducer, useState } from 'react';
import { AiProvider, SkeletonAlgorithm, SkeletonData } from '../../types/astrolabe';
import { useSystemStore } from '../store/useSystemStore';
import { shapeManager } from '../utils/ShapeManager';
import { rasterizeSvgToBase64 } from '../renderers/ShapePreviewRenderer';
import { customShapeService } from '../services/customShapeService';

export type WizardStep = 'source-selection' | 'configure-generate' | 'preview-save' | 'edit-list';

interface WizardState {
  step: WizardStep;
  sourceType: 'upload' | 'prompt';
  shapeName: string;
  imageBase64: string | null;
  sourceFilename: string | null;
  prompt: string;
  provider: AiProvider;
  apiKey: string;
  saveApiKey: boolean;
  isGeneratingImage: boolean;
  turdsize: number;
  alphamax: number;
  isTracing: boolean;
  algorithm: SkeletonAlgorithm;
  tracedSvgContent: string | null;
  tracedSkeletonData: SkeletonData | null;
  selectedLOD: number;
  availableShapes: string[];
  selectedShapeToEdit: string | null;
}

type WizardAction =
  | { type: 'PATCH'; patch: Partial<WizardState> };

function wizardReducer(state: WizardState, action: WizardAction): WizardState {
  return { ...state, ...action.patch };
}

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export function useCustomShapeWizard(
  initialMode: 'create' | 'edit',
  onClose: () => void
) {
  const setToastMessage = useSystemStore((s) => s.setToastMessage);
  const [pendingDeleteShape, setPendingDeleteShape] = useState<string | null>(null);

  const [state, dispatch] = useReducer(wizardReducer, {
    step: initialMode === 'edit' ? 'edit-list' : 'source-selection',
    sourceType: 'upload',
    shapeName: '',
    imageBase64: null,
    sourceFilename: null,
    prompt: 'a celestial dragon silhouette, solid black on transparent background',
    provider: 'gemini',
    apiKey: '',
    saveApiKey: true,
    isGeneratingImage: false,
    turdsize: 2,
    alphamax: 1.0,
    isTracing: false,
    algorithm: 'thinning',
    tracedSvgContent: null,
    tracedSkeletonData: null,
    selectedLOD: 10,
    availableShapes: [],
    selectedShapeToEdit: null,
  });

  const patch = (p: Partial<WizardState>) => dispatch({ type: 'PATCH', patch: p });

  useEffect(() => {
    patch({ apiKey: customShapeService.getSavedApiKey(state.provider) });
  }, [state.provider]);

  useEffect(() => {
    patch({ availableShapes: shapeManager.getAvailableShapes() });
  }, []);

  const handleSelectImageFile = async () => {
    try {
      const res = await customShapeService.selectImageFile();
      if (res.success && res.data) {
        const baseName = res.data.filename.split('.')[0] || 'shape';
        patch({
          imageBase64: res.data.base64Data,
          sourceFilename: res.data.filename,
          shapeName: baseName.toLowerCase().replace(/[^a-z0-9_-]/g, '_'),
          step: 'configure-generate',
        });
      } else if (!res.success && res.error && res.code !== 'ERR_USER_CANCELED') {
        setToastMessage({ type: 'error', text: `Failed to select image: ${res.error}` });
      }
    } catch (err: unknown) {
      setToastMessage({ type: 'error', text: `File select error: ${getErrorMessage(err)}` });
    }
  };

  const handleGenerateImage = async () => {
    if (!state.prompt.trim()) {
      setToastMessage({ type: 'error', text: 'Prompt is required.' });
      return;
    }
    if (!state.apiKey.trim()) {
      setToastMessage({ type: 'error', text: 'API Key is required to call image generator.' });
      return;
    }

    patch({ isGeneratingImage: true });
    try {
      customShapeService.persistApiKey(state.provider, state.apiKey, state.saveApiKey);
      const res = await customShapeService.generateImageFromPrompt(
        state.prompt,
        state.provider,
        state.apiKey
      );
      if (res.success && res.data) {
        const derivedName =
          state.prompt
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, '')
            .split(/\s+/)
            .slice(0, 3)
            .join('_') || 'ai_shape';
        patch({
          imageBase64: res.data,
          sourceFilename: `ai_generated_${state.provider}.png`,
          shapeName: derivedName,
        });
        setToastMessage({ type: 'success', text: 'Silhouette generated successfully!' });
      } else {
        setToastMessage({ type: 'error', text: res.error || 'Failed to generate image.' });
      }
    } catch (err: unknown) {
      setToastMessage({ type: 'error', text: `Generation error: ${getErrorMessage(err)}` });
    } finally {
      patch({ isGeneratingImage: false });
    }
  };

  const handleTraceImage = async () => {
    if (!state.imageBase64) {
      setToastMessage({ type: 'error', text: 'No source image loaded.' });
      return;
    }
    if (!state.shapeName.trim()) {
      setToastMessage({ type: 'error', text: 'Shape name is required.' });
      return;
    }

    patch({ isTracing: true });
    try {
      const res = await customShapeService.traceAndSkeletonize(state.imageBase64, {
        turdsize: state.turdsize,
        alphamax: state.alphamax,
        algorithm: state.algorithm,
      });
      if (res.success && res.data) {
        patch({
          tracedSvgContent: res.data.svgContent,
          tracedSkeletonData: res.data.skeletonData,
          step: 'preview-save',
        });
      } else {
        setToastMessage({ type: 'error', text: res.error || 'Tracing failed.' });
      }
    } catch (err: unknown) {
      setToastMessage({ type: 'error', text: `Tracing error: ${getErrorMessage(err)}` });
    } finally {
      patch({ isTracing: false });
    }
  };

  const handleSaveShape = async () => {
    if (!state.shapeName.trim() || !state.tracedSvgContent || !state.tracedSkeletonData) return;
    try {
      const { res, cleanName } = await customShapeService.saveCustomShape(
        state.shapeName,
        state.tracedSvgContent,
        state.tracedSkeletonData
      );
      if (res.success) {
        setToastMessage({
          type: 'success',
          text: `Custom shape "${cleanName}" saved successfully!`,
        });
        onClose();
      } else {
        setToastMessage({ type: 'error', text: res.error || 'Failed to save shape.' });
      }
    } catch (err: unknown) {
      setToastMessage({ type: 'error', text: `Save error: ${getErrorMessage(err)}` });
    }
  };

  const handleEditShapeSelect = async (name: string) => {
    try {
      patch({ selectedShapeToEdit: name, shapeName: name });
      const loaded = await customShapeService.loadShapeForEditing(name);
      if (loaded) {
        patch({
          tracedSvgContent: loaded.svgContent,
          tracedSkeletonData: loaded.skeletonData,
          step: 'preview-save',
        });
      } else {
        setToastMessage({
          type: 'error',
          text: 'Failed to load shape/skeleton data. Custom skeletons may not exist for built-in shapes.',
        });
      }
    } catch (err: unknown) {
      setToastMessage({ type: 'error', text: `Load error: ${getErrorMessage(err)}` });
    }
  };

  const handleRedoTrace = () => {
    if (!state.tracedSvgContent) return;
    try {
      const base64Image = rasterizeSvgToBase64(state.tracedSvgContent);
      patch({
        imageBase64: base64Image,
        sourceFilename: 'recreated_silhouette.png',
        sourceType: 'upload',
        step: 'configure-generate',
      });
    } catch (err: unknown) {
      setToastMessage({ type: 'error', text: `Failed to redo trace: ${getErrorMessage(err)}` });
    }
  };

  const confirmDeleteShape = async () => {
    if (!pendingDeleteShape) return;
    const name = pendingDeleteShape;
    setPendingDeleteShape(null);
    try {
      const res = await customShapeService.deleteCustomShape(name);
      if (res.success) {
        setToastMessage({ type: 'success', text: `Custom shape "${name}" deleted.` });
        patch({
          availableShapes: shapeManager.getAvailableShapes(),
          selectedShapeToEdit: state.selectedShapeToEdit === name ? null : state.selectedShapeToEdit,
        });
      } else {
        setToastMessage({ type: 'error', text: res.error || 'Failed to delete shape.' });
      }
    } catch (err: unknown) {
      setToastMessage({ type: 'error', text: `Delete error: ${getErrorMessage(err)}` });
    }
  };

  return {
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
  };
}
