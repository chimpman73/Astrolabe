import React from 'react';
import { ChevronLeft, Trash2 } from 'lucide-react';

interface ShapeLibraryStepProps {
  availableShapes: string[];
  onBack: () => void;
  onEditShape: (name: string) => void;
  onDeleteShape: (name: string) => void;
}

export const ShapeLibraryStep: React.FC<ShapeLibraryStepProps> = ({
  availableShapes,
  onBack,
  onEditShape,
  onDeleteShape,
}) => {
  return (
    <div className="wizard-step-stack">
      <div className="wizard-step-header">
        <h4 className="font-title wizard-step-heading">Library Custom Shapes</h4>
        <button type="button" onClick={onBack} className="wizard-back-btn">
          <ChevronLeft size={14} /> Back to wizard start
        </button>
      </div>

      <div className="wizard-library-container">
        {availableShapes.length > 0 ? (
          <table className="wizard-library-table">
            <thead>
              <tr>
                <th>Shape Name</th>
                <th className="wizard-library-actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {availableShapes.map((name) => (
                <tr key={name}>
                  <td className="wizard-library-name">{name}</td>
                  <td className="wizard-library-actions">
                    <button
                      type="button"
                      onClick={() => onEditShape(name)}
                      className="btn-secondary wizard-sm-btn"
                      title="Edit/Preview shape details"
                    >
                      Edit & Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteShape(name)}
                      className="btn-danger-outline wizard-sm-btn wizard-inline-btn"
                      title="Delete shape files"
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="modal-empty-state">
            No custom shapes found. Generate or trace a new shape using the wizard!
          </div>
        )}
      </div>
    </div>
  );
};
