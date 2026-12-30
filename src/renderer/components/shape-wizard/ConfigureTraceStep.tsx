import React from 'react';
import { ChevronLeft, ChevronRight, RefreshCw, Sparkles } from 'lucide-react';
import { AiProvider, SkeletonAlgorithm } from '../../services/customShapeService';

interface ConfigureTraceStepProps {
  sourceType: 'upload' | 'prompt';
  shapeName: string;
  setShapeName: (name: string) => void;
  imageBase64: string | null;
  sourceFilename: string | null;
  prompt: string;
  setPrompt: (prompt: string) => void;
  provider: AiProvider;
  setProvider: (provider: AiProvider) => void;
  apiKey: string;
  setApiKey: (key: string) => void;
  saveApiKey: boolean;
  setSaveApiKey: (save: boolean) => void;
  isGeneratingImage: boolean;
  onGenerateImage: () => void;
  turdsize: number;
  setTurdsize: (v: number) => void;
  alphamax: number;
  setAlphamax: (v: number) => void;
  algorithm: SkeletonAlgorithm;
  setAlgorithm: (alg: SkeletonAlgorithm) => void;
  isTracing: boolean;
  onTraceImage: () => void;
  onBack: () => void;
}

export const ConfigureTraceStep: React.FC<ConfigureTraceStepProps> = ({
  sourceType,
  shapeName,
  setShapeName,
  imageBase64,
  sourceFilename,
  prompt,
  setPrompt,
  provider,
  setProvider,
  apiKey,
  setApiKey,
  saveApiKey,
  setSaveApiKey,
  isGeneratingImage,
  onGenerateImage,
  turdsize,
  setTurdsize,
  alphamax,
  setAlphamax,
  algorithm,
  setAlgorithm,
  isTracing,
  onTraceImage,
  onBack,
}) => {
  return (
    <div className="wizard-step-stack">
      <div className="wizard-step-header">
        <h4 className="font-title wizard-step-heading">
          {sourceType === 'prompt' ? 'AI Silhouette Generation' : 'Trace Source Configuration'}
        </h4>
        <button type="button" onClick={onBack} className="wizard-back-btn">
          <ChevronLeft size={14} /> Back to source selection
        </button>
      </div>

      {sourceType === 'prompt' && (
        <div className="wizard-panel-box">
          <div className="wizard-field">
            <label className="wizard-field-label">AI Text Prompt</label>
            <textarea
              rows={2}
              className="editor-textarea"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. solid black silhouette of a griffin, flying pose, white background"
            />
          </div>

          <div className="wizard-two-col">
            <div className="wizard-field">
              <label className="wizard-field-label">AI Model Provider</label>
              <select
                className="editor-select"
                value={provider}
                onChange={(e) => setProvider(e.target.value as AiProvider)}
              >
                <option value="gemini">Google Gemini (Imagen 3)</option>
                <option value="openai">OpenAI (DALL-E 3)</option>
              </select>
            </div>

            <div className="wizard-field">
              <label className="wizard-field-label">
                API Key ({provider === 'gemini' ? 'Studio Key' : 'Secret Key'})
              </label>
              <input
                type="password"
                className="editor-input"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={`Paste your ${provider} api key`}
              />
            </div>
          </div>

          <div className="wizard-step-header">
            <label className="editor-flag-label">
              <input
                type="checkbox"
                checked={saveApiKey}
                onChange={(e) => setSaveApiKey(e.target.checked)}
              />
              Save API key in LocalStorage
            </label>

            <button
              type="button"
              onClick={onGenerateImage}
              disabled={isGeneratingImage}
              className="btn-primary-gold wizard-inline-btn"
            >
              {isGeneratingImage ? (
                <>
                  <RefreshCw size={14} className="spin-icon" /> Generating...
                </>
              ) : (
                <>
                  <Sparkles size={14} /> Generate Silhouette
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {imageBase64 ? (
        <div className="wizard-two-col wizard-two-col--top">
          <div className="wizard-panel-box">
            <div className="wizard-source-preview-row">
              <div className="wizard-source-thumb">
                <img src={`data:image/png;base64,${imageBase64}`} alt="Source Silhouette Preview" />
              </div>
              <div>
                <span className="wizard-field-label">Source Silhouette</span>
                <span className="wizard-mono-sub">
                  {sourceFilename || 'recreated_silhouette.png'}
                </span>
              </div>
            </div>

            <div className="wizard-field">
              <label className="wizard-field-label">Shape Library Name</label>
              <input
                type="text"
                className="editor-input"
                value={shapeName}
                onChange={(e) =>
                  setShapeName(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '_'))
                }
                placeholder="e.g. custom_pegasus"
              />
            </div>
          </div>

          <div className="wizard-panel-box">
            <h5 className="wizard-panel-title">Tracing Configuration</h5>

            <div className="wizard-field">
              <div className="wizard-slider-header">
                <span>Stray Spot Culling (Turdsize)</span>
                <span className="wizard-mono-value">{turdsize}px</span>
              </div>
              <input
                type="range"
                min="0"
                max="40"
                className="wizard-range"
                value={turdsize}
                onChange={(e) => setTurdsize(parseInt(e.target.value, 10))}
              />
              <span className="wizard-help-text">
                Ignores spot noise/stray pixel clusters smaller than this radius.
              </span>
            </div>

            <div className="wizard-field">
              <div className="wizard-slider-header">
                <span>Corner Threshold (Alphamax)</span>
                <span className="wizard-mono-value">{alphamax.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="1.3"
                step="0.05"
                className="wizard-range"
                value={alphamax}
                onChange={(e) => setAlphamax(parseFloat(e.target.value))}
              />
              <span className="wizard-help-text">
                Lower makes path corners more sharp/angular; higher makes them smoother/circular.
              </span>
            </div>

            <div className="wizard-field">
              <label className="wizard-field-label">Internal Wireframe Generator</label>
              <select
                className="editor-select"
                value={algorithm}
                onChange={(e) => setAlgorithm(e.target.value as SkeletonAlgorithm)}
              >
                <option value="thinning">Morphological Thinning (Classic Spine)</option>
                <option value="triangulation">Geometric Triangulation (Volumetric Mesh)</option>
              </select>
              <span className="wizard-help-text">
                Thinning creates a 1D stick-figure spine; Triangulation creates a dense mesh of
                triangles/polygons.
              </span>
            </div>

            <div className="wizard-actions-right">
              <button
                type="button"
                onClick={onTraceImage}
                disabled={isTracing}
                className="btn-primary-gold wizard-inline-btn"
              >
                {isTracing ? (
                  <>
                    <RefreshCw size={14} className="spin-icon" /> Tracing Path...
                  </>
                ) : (
                  <>
                    Trace & Generate Constellation <ChevronRight size={15} />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        sourceType === 'upload' && (
          <div className="wizard-empty-drop">
            No image file selected. Please click upload to select an image.
          </div>
        )
      )}
    </div>
  );
};
