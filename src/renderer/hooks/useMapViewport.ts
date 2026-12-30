import { useState, useEffect, useMemo, useCallback } from 'react';
import { CrystalSphere, CelestialObject } from '../../types/astrolabe';
import { AutoFitCalculator } from '../utils/AutoFitCalculator';
import { calculateShellRadiusAU, NAV_CHART_LAYOUT_RATIOS } from '../utils/sphereLayout';

export function useMapViewport(
  activeSphere: CrystalSphere | null,
  objects: CelestialObject[],
  isPrimary: (obj: CelestialObject) => boolean,
  _mapTheme: string,
  containerRef: React.RefObject<HTMLDivElement | null>
) {
  const [dimensions, setDimensions] = useState({ width: 850, height: 600 });
  const [{ zoom, pan }, setViewport] = useState({ zoom: 1, pan: { x: 425, y: 300 } });

  const baseZoom = useMemo(() => {
    return activeSphere ? AutoFitCalculator.calculateAutoFit(dimensions, activeSphere).zoom : 1;
  }, [dimensions, activeSphere]);

  const setZoom = useCallback((fn: (z: number) => number) => {
    setViewport(prev => ({ ...prev, zoom: fn(prev.zoom) }));
  }, []);

  const setPan = useCallback((fn: (p: { x: number; y: number }) => { x: number; y: number }) => {
    setViewport(prev => ({ ...prev, pan: fn(prev.pan) }));
  }, []);

  const panLimits = useMemo(() => {
    const shellRadiusModel = calculateShellRadiusAU(activeSphere, objects, isPrimary);
    
    const topMarginAU = shellRadiusModel * NAV_CHART_LAYOUT_RATIOS.TOP_MARGIN;
    const rightMarginAU = shellRadiusModel * NAV_CHART_LAYOUT_RATIOS.RIGHT_MARGIN;
    const leftMarginAU = shellRadiusModel * NAV_CHART_LAYOUT_RATIOS.LEFT_MARGIN;

    const directoryWidthModel = shellRadiusModel;

    const paperWidthModel = leftMarginAU + rightMarginAU;
    const paperHeightModel = topMarginAU * 2;
    
    const totalWidthModel = paperWidthModel * NAV_CHART_LAYOUT_RATIOS.DESK_PADDING;
    const totalHeightModel = paperHeightModel * NAV_CHART_LAYOUT_RATIOS.DESK_PADDING;
    
    return { width: totalWidthModel, height: totalHeightModel, directoryWidthModel };
  }, [objects, activeSphere, isPrimary]);

  const minZoomLimit = useMemo(() => {
    if (!panLimits || dimensions.width === 0) return 0.5;
    const deskMargin = 40;
    const minZoomX = (dimensions.width - deskMargin * 2) / panLimits.width;
    const minZoomY = (dimensions.height - deskMargin * 2) / panLimits.height;
    return Math.max(Math.min(minZoomX, minZoomY), 0.1);
  }, [panLimits, dimensions]);

  const constrainPan = useCallback((p: { x: number; y: number }, z: number) => {
    if (!panLimits) return p;
    const paperW = panLimits.width * z;
    const paperH = panLimits.height * z;
    const deskMargin = 40;
    
    let minX, maxX, minY, maxY;
    
    // Adjust the center offset because the parchment is asymmetrical
    const leftMarginAU = panLimits.directoryWidthModel * NAV_CHART_LAYOUT_RATIOS.LEFT_MARGIN;
    const rightMarginAU = panLimits.directoryWidthModel * NAV_CHART_LAYOUT_RATIOS.RIGHT_MARGIN;
    const centerX_px = ((-leftMarginAU + rightMarginAU) / 2) * z;
    const xOffset = -centerX_px + 5;
    
    if (paperW <= dimensions.width) {
      minX = dimensions.width / 2 + xOffset;
      maxX = dimensions.width / 2 + xOffset;
    } else {
      minX = dimensions.width - deskMargin - paperW / 2 + xOffset;
      maxX = paperW / 2 + deskMargin + xOffset;
    }
    
    if (paperH <= dimensions.height) {
      minY = dimensions.height / 2;
      maxY = dimensions.height / 2;
    } else {
      minY = dimensions.height - deskMargin - paperH / 2;
      maxY = paperH / 2 + deskMargin;
    }
    
    return {
      x: Math.max(minX, Math.min(p.x, maxX)),
      y: Math.max(minY, Math.min(p.y, maxY))
    };
  }, [panLimits, dimensions]);

  useEffect(() => {
    if (zoom < minZoomLimit) {
      setViewport(prev => ({
        zoom: minZoomLimit,
        pan: constrainPan(prev.pan, minZoomLimit),
      }));
    }
  }, [minZoomLimit, zoom, constrainPan]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width, height } = entries[0].contentRect;
      setDimensions({ width, height });
    });

    resizeObserver.observe(container);
    return () => {
      resizeObserver.disconnect();
    };
  }, [containerRef]);

  return {
    dimensions,
    zoom,
    pan,
    setViewport,
    setZoom,
    setPan,
    baseZoom,
    panLimits,
    minZoomLimit,
    constrainPan,
  };
}
