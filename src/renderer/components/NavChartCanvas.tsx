import { useRef, useEffect, useState, useMemo, useCallback, forwardRef, useImperativeHandle } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { CelestialObject } from '../../types/astrolabe';
import { MapStyleContext } from '../../types/renderer';
import { useFontsLoaded } from '../hooks/useFontsLoaded';
import { useSystemStore } from '../store/useSystemStore';
import { getAllSystemObjects, calculateSystemPositions } from '../utils/orbitMath';
import {
  buildObjectIndex,
  cullSubOrbiters,
  getVisibleSystemObjects,
  isPrimaryObject,
} from '../utils/sphereLayout';
import { AutoFitCalculator } from '../utils/AutoFitCalculator';
import { NavigationChartRenderer } from '../renderers/NavigationChartRenderer';
import { vellumStyleConfig, spaceStyleConfig } from '../renderers/ChartStyleConfigs';
import { exportNavigationChart } from '../renderers/ExportDirectoryRenderer';
import { useMapViewport } from '../hooks/useMapViewport';
import { useMapInteractions } from '../hooks/useMapInteractions';

export interface NavChartCanvasHandle {
  handleZoom: (factor: number) => void;
  handleAutoFit: () => void;
  handleExport: () => Promise<void>;
}

const MAX_ZOOM = 1000;

interface NavChartCanvasProps {
  mapTheme: 'parchment' | 'space';
}

export const NavChartCanvas = forwardRef<NavChartCanvasHandle, NavChartCanvasProps>(({ mapTheme }, ref) => {
  const {
    activeSphere,
    currentSystemDate,
    setToastMessage,
    viewMode,
    decorations,
    selectedObjectId,
    updateCelestialObject,
  } = useSystemStore(
    useShallow((s) => ({
      activeSphere: s.activeSphere,
      currentSystemDate: s.currentSystemDate,
      setToastMessage: s.setToastMessage,
      viewMode: s.viewMode,
      decorations: s.decorations,
      selectedObjectId: s.selectedObjectId,
      updateCelestialObject: s.updateCelestialObject,
    }))
  );

  const [forceRenderState, setForceRenderState] = useState(0);
  const forceRedraw = useCallback(() => setForceRenderState((s) => s + 1), []);

  const renderersRef = useRef<{ vellum: NavigationChartRenderer; space: NavigationChartRenderer } | null>(null);
  if (!renderersRef.current) {
    renderersRef.current = {
      vellum: new NavigationChartRenderer(vellumStyleConfig, forceRedraw),
      space: new NavigationChartRenderer(spaceStyleConfig, forceRedraw),
    };
  }

  const objects = useMemo(
    () => (activeSphere ? getAllSystemObjects(activeSphere) : []),
    [activeSphere]
  );

  const objectIndex = useMemo(() => buildObjectIndex(objects), [objects]);

  const isPrimary = useCallback(
    (obj: CelestialObject) => isPrimaryObject(obj, objectIndex),
    [objectIndex]
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const {
    dimensions,
    zoom,
    pan,
    setViewport,
    setPan,
    baseZoom,
    minZoomLimit,
    constrainPan,
  } = useMapViewport(activeSphere, objects, isPrimary, mapTheme, containerRef);

  const fontsLoaded = useFontsLoaded();

  const visibleObjects = useMemo(
    () => getVisibleSystemObjects(objects, viewMode),
    [objects, viewMode]
  );

  const positions = useMemo(
    () => (activeSphere ? calculateSystemPositions(activeSphere, currentSystemDate) : {}),
    [activeSphere, currentSystemDate]
  );

  const handleAutoFit = useCallback(() => {
    const { zoom: fitZoom, pan: fitPan } = AutoFitCalculator.calculateAutoFit(dimensions, activeSphere);
    setViewport({ zoom: fitZoom, pan: fitPan });
  }, [dimensions, activeSphere, setViewport]);

  const handleExport = useCallback(async () => {
    const renderer = mapTheme === 'parchment' ? renderersRef.current!.vellum : renderersRef.current!.space;
    await exportNavigationChart({
      mapTheme,
      activeSphere,
      currentSystemDate,
      objects,
      visibleObjects,
      isPrimary,
      setToastMessage,
      renderer,
    });
  }, [mapTheme, activeSphere, currentSystemDate, objects, visibleObjects, isPrimary, setToastMessage]);

  useImperativeHandle(ref, () => ({
    handleZoom: (factor: number) => {
      setViewport((prev) => {
        const newZoom = Math.max(Math.min(prev.zoom * factor, MAX_ZOOM), minZoomLimit);
        return { zoom: newZoom, pan: constrainPan(prev.pan, newZoom) };
      });
    },
    handleAutoFit,
    handleExport,
  }), [setViewport, minZoomLimit, constrainPan, handleAutoFit, handleExport]);

  const lastDimensions = useRef({ width: 0, height: 0 });
  const lastFitSphere = useRef<string | null>(null);

  useEffect(() => {
    if (dimensions.width > 0 && dimensions.height > 0) {
      if (
        lastFitSphere.current !== activeSphere?.sphereName ||
        lastDimensions.current.width !== dimensions.width ||
        lastDimensions.current.height !== dimensions.height
      ) {
        handleAutoFit();
        lastFitSphere.current = activeSphere?.sphereName || null;
        lastDimensions.current = dimensions;
      }
    }
  }, [activeSphere?.sphereName, dimensions, handleAutoFit]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const activePan = constrainPan(pan, zoom);
    const renderer = mapTheme === 'parchment' ? renderersRef.current!.vellum : renderersRef.current!.space;

    const project = (xModel: number, yModel: number) => ({
      x: activePan.x + xModel * zoom,
      y: activePan.y + yModel * zoom,
    });

    const activeVisibleObjects = cullSubOrbiters(visibleObjects, objects, zoom, isPrimary);

    const context: MapStyleContext = {
      ctx,
      width: dimensions.width,
      height: dimensions.height,
      activeZoom: zoom,
      baseZoom,
      activePan,
      objects,
      visibleObjects: activeVisibleObjects,
      positions,
      activeSphere,
      currentSystemDate,
      isPrimary,
      project,
      decorations,
      fontsLoaded,
      selectedObjectId,
    };

    renderer.render(context);
  }, [
    activeSphere,
    currentSystemDate,
    zoom,
    pan,
    baseZoom,
    constrainPan,
    mapTheme,
    objects,
    visibleObjects,
    isPrimary,
    positions,
    dimensions,
    fontsLoaded,
    decorations,
    selectedObjectId,
    forceRenderState,
  ]);

  const {
    handleMouseDown,
    handleMouseMove,
    handleMouseUpOrLeave,
    handleWheel,
  } = useMapInteractions({
    selectedObjectId,
    objects,
    activeSphere,
    zoom,
    pan,
    baseZoom,
    minZoomLimit,
    setViewport,
    setPan,
    constrainPan,
    updateCelestialObject,
    canvasRef,
    getAllSystemObjects,
  });

  return (
    <div ref={containerRef} className="navchart-canvas-container">
      <canvas
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
        onWheel={handleWheel}
        className="navchart-canvas"
      />
    </div>
  );
});
