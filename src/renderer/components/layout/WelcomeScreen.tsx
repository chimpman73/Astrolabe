import React from 'react';
import { Compass } from 'lucide-react';

export const WelcomeScreen: React.FC = () => {
  return (
    <div className="welcome-screen parchment-texture">
      <Compass size={80} strokeWidth={1} className="welcome-screen-icon" />
      <h2 className="font-title welcome-screen-title">Uncharted Crystal Sphere</h2>
      <p className="welcome-screen-desc">
        Please open an existing Spelljammer crystal system configuration file or select a directory
        using the file menu above to populate active orbit charts.
      </p>

      <div className="welcome-quickstart">
        <span className="welcome-quickstart-heading">Navigator Quick Start:</span>
        <div>
          1. Click <span className="welcome-kbd">Open System</span> in the top-left header.
        </div>
        <div>2. Set the save directory path if it is currently empty.</div>
        <div>
          3. Pick <span className="welcome-mono">solar_system.json</span> to load the preview maps.
        </div>
      </div>
    </div>
  );
};
