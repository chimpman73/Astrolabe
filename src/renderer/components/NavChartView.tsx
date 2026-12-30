import React, { useRef, useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useSystemStore } from '../store/useSystemStore';
import { Play, Pause, FastForward, RotateCcw, Download, ZoomIn, ZoomOut, Maximize, ChevronLeft, Sparkles } from 'lucide-react';
import { NavChartCanvas, NavChartCanvasHandle } from './NavChartCanvas';
import { getAllSystemObjects } from '../utils/orbitMath';

interface NavChartViewProps {
  onCollapse?: () => void;
}

export const NavChartView: React.FC<NavChartViewProps> = ({ onCollapse }) => {
  const {
    currentSystemDate,
    setCurrentSystemDate,
    advanceSystemDate,
    generateDecorations,
    activeSphere
  } = useSystemStore(
    useShallow((s) => ({
      currentSystemDate: s.currentSystemDate,
      setCurrentSystemDate: s.setCurrentSystemDate,
      advanceSystemDate: s.advanceSystemDate,
      generateDecorations: s.generateDecorations,
      activeSphere: s.activeSphere,
    }))
  );

  const canvasRef = useRef<NavChartCanvasHandle>(null);

  // Animation state
  const [isPlaying, setIsPlaying] = useState(false);
  const [playSpeed, setPlaySpeed] = useState(1); // days per frame
  const animationRef = useRef<number | null>(null);

  // Calculate dynamic simulation time
  const baseYear = activeSphere?.campaignYear ?? 1000;
  const baseDay = activeSphere?.campaignDay ?? 1;
  const totalDays = Math.floor(currentSystemDate);
  const displayedYear = baseYear + Math.floor((baseDay - 1 + totalDays) / 365);
  // Ensure modulo handles negatives correctly if currentSystemDate is negative
  let dayMod = (baseDay - 1 + totalDays) % 365;
  if (dayMod < 0) dayMod += 365;
  const displayedDay = dayMod + 1;

  // Map theme (space vs parchment)
  const [mapTheme, setMapTheme] = useState<'parchment' | 'space'>('parchment');

  // Playback loop
  useEffect(() => {
    if (isPlaying) {
      const step = () => {
        advanceSystemDate(playSpeed);
        animationRef.current = requestAnimationFrame(step);
      };
      animationRef.current = requestAnimationFrame(step);
    } else {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
    }

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isPlaying, playSpeed, advanceSystemDate]);

  return (
    <div className="navchart-view-content">
      {/* Toolbar Overlay */}
      <div className="save-manager-header panel-header-full navchart-toolbar">
        <div className="save-manager-header-title">
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              className="save-manager-collapse-btn"
              title="Collapse Map Panel"
              aria-label="Collapse Map Panel"
            >
              <ChevronLeft size={14} />
            </button>
          )}
          <h4 className="font-title panel-header-heading">
            Navigation Chart
          </h4>

          <div className="toolbar-divider" />

          {/* Speed Controls */}
          <div className="toolbar-group">
            <button
              type="button"
              onClick={() => setIsPlaying(!isPlaying)}
              className="toolbar-icon-btn toolbar-icon-btn--accent"
              title={isPlaying ? 'Pause Animation' : 'Play Animation'}
            >
              {isPlaying ? <Pause size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" />}
            </button>
            <button
              type="button"
              onClick={() => advanceSystemDate(10)}
              className="toolbar-icon-btn"
              title="Forward 10 Days"
            >
              <FastForward size={12} />
            </button>
            <button
              type="button"
              onClick={() => setCurrentSystemDate(0)}
              className="toolbar-icon-btn"
              title="Reset Timeline"
            >
              <RotateCcw size={12} />
            </button>

            <div className="toolbar-speed-group">
              <span className="toolbar-label">SPEED:</span>
              <select
                value={playSpeed}
                onChange={(e) => setPlaySpeed(Number(e.target.value))}
                className="toolbar-select scroll-border"
              >
                <option value={0.1}>0.1x</option>
                <option value={0.5}>0.5x</option>
                <option value={1}>1.0x</option>
                <option value={5}>5.0x</option>
                <option value={10}>10.0x</option>
              </select>
            </div>
          </div>

          <div className="toolbar-divider" />

          {/* Calendar Date (Editable) */}
          <div className="toolbar-date-group">
            <span className="toolbar-label">{activeSphere?.epoch || 'AC'}</span>
            <input
              type="number"
              className="toolbar-date-input toolbar-date-input--year"
              value={displayedYear}
              onChange={e => {
                const yr = parseInt(e.target.value, 10);
                if (!isNaN(yr)) {
                  const baseTotal = baseYear * 365 + (baseDay - 1);
                  const newTotal = yr * 365 + (displayedDay - 1);
                  setCurrentSystemDate(newTotal - baseTotal);
                }
              }}
            />
            <span className="toolbar-label">Day</span>
            <input
              type="number"
              min="1"
              max="365"
              className="toolbar-date-input toolbar-date-input--day"
              value={displayedDay}
              onChange={e => {
                const dy = parseInt(e.target.value, 10);
                if (!isNaN(dy)) {
                  const baseTotal = baseYear * 365 + (baseDay - 1);
                  const newTotal = displayedYear * 365 + (dy - 1);
                  setCurrentSystemDate(newTotal - baseTotal);
                }
              }}
            />
          </div>
        </div>

        {/* Map navigation and theme items */}
        <div className="toolbar-group">
          <span className="toolbar-label">Skin:</span>
          <button
            type="button"
            onClick={() => setMapTheme('parchment')}
            className={`toolbar-skin-btn ${mapTheme === 'parchment' ? 'is-parchment' : ''}`}
          >
            Vellum
          </button>
          <button
            type="button"
            onClick={() => setMapTheme('space')}
            className={`toolbar-skin-btn ${mapTheme === 'space' ? 'is-space' : ''}`}
          >
            Starfield
          </button>

          <div className="toolbar-divider" />

          {mapTheme === 'parchment' && (
            <button
              type="button"
              onClick={() => {
                let maxDist = 0.1;
                (activeSphere ? getAllSystemObjects(activeSphere) : []).forEach((o) => {
                  if (o.type === 'note' || o.type === 'legend' || o.type === 'constellation') return;
                  const dist = (o.distanceOrbited || 0) * (activeSphere?.orbitalDrawStrength || 1);
                  if (dist > maxDist) maxDist = dist;
                });
                generateDecorations(maxDist * 2);
              }}
              title="Regenerate Parchment Stains"
              className="compact-toggle-btn scroll-border"
            >
              <Sparkles size={12} /> Stains
            </button>
          )}

          <button
            type="button"
            onClick={() => canvasRef.current?.handleZoom(1.2)}
            title="Zoom In"
            className="toolbar-icon-btn scroll-border"
          >
            <ZoomIn size={12} />
          </button>
          <button
            type="button"
            onClick={() => canvasRef.current?.handleZoom(0.8)}
            title="Zoom Out"
            className="toolbar-icon-btn scroll-border"
          >
            <ZoomOut size={12} />
          </button>
          <button
            type="button"
            onClick={() => canvasRef.current?.handleAutoFit()}
            title="Auto-Fit System"
            className="toolbar-icon-btn scroll-border"
          >
            <Maximize size={12} />
          </button>
          <button
            type="button"
            onClick={() => canvasRef.current?.handleExport()}
            className="compact-export-btn"
          >
            <Download size={11} /> Export
          </button>
        </div>
      </div>

      {/* Map Canvas Component */}
      <NavChartCanvas ref={canvasRef} mapTheme={mapTheme} />

    </div>
  );
};
