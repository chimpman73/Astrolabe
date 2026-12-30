import React from 'react';
import { Sparkles, Upload } from 'lucide-react';

interface SourceSelectionStepProps {
  onSelectUpload: () => void;
  onSelectPrompt: () => void;
  onOpenLibrary: () => void;
}

export const SourceSelectionStep: React.FC<SourceSelectionStepProps> = ({
  onSelectUpload,
  onSelectPrompt,
  onOpenLibrary,
}) => {
  return (
    <div className="wizard-center-step">
      <h4 className="font-title wizard-step-heading">Choose Silhouette Source</h4>
      <p className="wizard-description">
        To create a custom celestial world or constellation, you need a high-contrast
        black-and-white silhouette image. You can either import a local file or ask an AI to
        generate one.
      </p>

      <div className="wizard-source-grid">
        <button type="button" onClick={onSelectUpload} className="wizard-source-card">
          <Upload size={36} className="wizard-source-icon" />
          <span className="font-title wizard-source-title">Local Image</span>
          <span className="wizard-source-sub">Upload PNG/JPG file</span>
        </button>

        <button type="button" onClick={onSelectPrompt} className="wizard-source-card">
          <Sparkles size={36} className="wizard-source-icon" />
          <span className="font-title wizard-source-title">AI Image Prompt</span>
          <span className="wizard-source-sub">Generate silhouette with AI</span>
        </button>
      </div>

      <div className="wizard-footer-divider">
        <button type="button" onClick={onOpenLibrary} className="btn-secondary">
          Manage Shape Library / Edit Existing
        </button>
      </div>
    </div>
  );
};
