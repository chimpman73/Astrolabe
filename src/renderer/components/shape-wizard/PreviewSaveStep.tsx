import React, { useEffect, useRef } from 'react';
import { Check, ChevronLeft } from 'lucide-react';
import { renderShapePreviews } from '../../renderers/ShapePreviewRenderer';

interface PreviewSaveStepProps {
  tracedSvgContent: string;
  tracedSkeletonData: any;
  selectedLOD: number;
  setSelectedLOD: (lod: number) => void;
  isEditingExisting: boolean;
  onBack: () => void;
  onRedoTrace: () => void;
  onCancel: () => void;
  onSave: () => void;
}

export const PreviewSaveStep: React.FC<PreviewSaveStepProps> = ({
  tracedSvgContent,
  tracedSkeletonData,
  selectedLOD,
  setSelectedLOD,
  isEditingExisting,
  onBack,
  onRedoTrace,
  onCancel,
  onSave,
}) => {
  const silhouetteCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const outlineCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const constellationCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    renderShapePreviews({
      svgContent: tracedSvgContent,
      skeletonData: tracedSkeletonData,
      selectedLOD,
      silhouetteCanvas: silhouetteCanvasRef.current,
      outlineCanvas: outlineCanvasRef.current,
      constellationCanvas: constellationCanvasRef.current,
    });
  }, [tracedSvgContent, tracedSkeletonData, selectedLOD]);

  return (
    <div className="wizard-step-stack">
      <div className="wizard-step-header">
        <h4 className="font-title wizard-step-heading">
          Preview Vector Silhouette & Constellation Graph
        </h4>
        <button type="button" onClick={onBack} className="wizard-back-btn">
          <ChevronLeft size={14} />{' '}
          {isEditingExisting ? 'Back to library' : 'Back to configurations'}
        </button>
      </div>

      <div className="wizard-preview-grid">
        <div className="wizard-preview-col">
          <span className="wizard-preview-title">Vector Silhouette</span>
          <div className="wizard-canvas-frame">
            <canvas ref={silhouetteCanvasRef} width={180} height={180} className="wizard-preview-canvas" />
          </div>
          <span className="wizard-help-text">
            Solid rendering used for custom planets, stations, or sargasso clouds.
          </span>
        </div>

        <div className="wizard-preview-col">
          <span className="wizard-preview-title">Constellation Outline (LOD {selectedLOD})</span>
          <div className="wizard-canvas-frame">
            <canvas ref={outlineCanvasRef} width={180} height={180} className="wizard-preview-canvas" />
          </div>
          <span className="wizard-help-text">
            Samples stars and edges along the boundary path outline.
          </span>
        </div>

        <div className="wizard-preview-col">
          <span className="wizard-preview-title">Constellation Internal (LOD {selectedLOD})</span>
          <div className="wizard-canvas-frame">
            <canvas ref={constellationCanvasRef} width={180} height={180} className="wizard-preview-canvas" />
          </div>
          <span className="wizard-help-text">
            Samples stars and edges inside the shape body.
          </span>
        </div>
      </div>

      <div className="wizard-panel-box">
        <div className="wizard-slider-header">
          <span className="wizard-field-label">Preview Constellation Detail Level (LOD)</span>
          <span className="wizard-mono-value">
            LOD {selectedLOD} ({selectedLOD} outline nodes / {selectedLOD * 5} internal nodes)
          </span>
        </div>
        <input
          type="range"
          min="1"
          max="20"
          className="wizard-range"
          value={selectedLOD}
          onChange={(e) => setSelectedLOD(parseInt(e.target.value, 10))}
        />
        <span className="wizard-help-text">
          Constellations on the chart automatically switch detail levels matching their
          constellationDetail parameter (1 to 20).
        </span>
      </div>

      <div className="wizard-actions-right">
        <button
          type="button"
          onClick={onRedoTrace}
          className="btn-secondary"
          title="Recreate silhouette image and adjust tracing settings"
        >
          Redo / Adjust Parameters
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">
          Cancel
        </button>
        <button type="button" onClick={onSave} className="btn-primary-gold wizard-inline-btn">
          <Check size={14} /> Save Shape & Skeletons
        </button>
      </div>
    </div>
  );
};
