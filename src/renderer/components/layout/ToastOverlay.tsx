import React from 'react';
import { ToastMessage } from '../../../types/astrolabe';

interface ToastOverlayProps {
  toastMessage: ToastMessage | null;
}

export const ToastOverlay: React.FC<ToastOverlayProps> = ({ toastMessage }) => {
  if (!toastMessage) return null;

  return (
    <div className="toast-container">
      <div className={`toast-box ${toastMessage.type}`}>
        <span className={`toast-dot ${toastMessage.type}`} />
        {toastMessage.text}
      </div>
    </div>
  );
};
