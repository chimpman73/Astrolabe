import { useRef, useEffect, useMemo, forwardRef, useImperativeHandle } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { CelestialObject } from '../../types/astrolabe';
import { useFontsLoaded } from '../hooks/useFontsLoaded';
import { useSystemStore } from '../store/useSystemStore';
import { getAllSystemObjects } from '../utils/orbitMath';
import { saveCanvasExport } from '../utils/exportHelper';
import { SimpleVertBookmarkRenderer } from '../renderers/SimpleVertBookmarkRenderer';
import { vellumBookmarkStyleConfig, spaceBookmarkStyleConfig } from '../renderers/BookmarkStyleConfigs';
import { ScaleManager } from '../utils/ScaleManager';
import { buildObjectIndex, isGroupHidden, isPrimaryObject } from '../utils/sphereLayout';

export interface BookmarkCanvasHandle {
  handleExport: () => Promise<void>;
}

export const BookmarkCanvas = forwardRef<BookmarkCanvasHandle>((_props, ref) => {
  const {
    activeSphere,
    bookmarkBackgroundMode,
    bookmarkShowShell,
    bookmarkShowDistance,
    setToastMessage,
    viewMode,
  } = useSystemStore(
    useShallow((s) => ({
      activeSphere: s.activeSphere,
      bookmarkBackgroundMode: s.bookmarkBackgroundMode,
      bookmarkShowShell: s.bookmarkShowShell,
      bookmarkShowDistance: s.bookmarkShowDistance,
      setToastMessage: s.setToastMessage,
      viewMode: s.viewMode,
    }))
  );

  const fontsLoaded = useFontsLoaded();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const renderersRef = useRef<{
    dark: SimpleVertBookmarkRenderer;
    light: SimpleVertBookmarkRenderer;
  } | null>(null);
  if (!renderersRef.current) {
    renderersRef.current = {
      dark: new SimpleVertBookmarkRenderer(spaceBookmarkStyleConfig),
      light: new SimpleVertBookmarkRenderer(vellumBookmarkStyleConfig),
    };
  }

  const {
    planetaryObjects,
    shellBasisDistance,
    absoluteMaxDistance,
    visibleMaxDistance,
  } = useMemo(() => {
    const allObjects = activeSphere ? getAllSystemObjects(activeSphere) : [];
    const objectIndex = buildObjectIndex(allObjects);

    const isValidBookmarkObject = (obj: CelestialObject) =>
      (obj.distanceOrbited ?? -1) >= 0 &&
      isPrimaryObject(obj, objectIndex) &&
      obj.type !== 'constellation' &&
      obj.type !== 'group' &&
      obj.type !== 'note' &&
      obj.type !== 'legend';

    const planetary = activeSphere
      ? allObjects.filter(
          (obj) =>
            isValidBookmarkObject(obj) &&
            !obj.isHidden &&
            (viewMode === 'DM' || !obj.isDMOnly) &&
            !isGroupHidden(obj.groupId || obj.groupName, objectIndex, viewMode)
        )
      : [];

    const shellBasis = activeSphere
      ? allObjects
          .filter((obj) => isValidBookmarkObject(obj) && obj.affectsShellBoundary !== false)
          .reduce((max, obj) => Math.max(max, ScaleManager.getPhysicalReachAU(obj)), 0.1)
      : 0.1;

    const absMax = activeSphere
      ? allObjects
          .filter((obj) => isValidBookmarkObject(obj))
          .reduce((max, obj) => Math.max(max, ScaleManager.getPhysicalReachAU(obj)), 0.1)
      : 0.1;

    const visMax = planetary.reduce(
      (max, obj) => Math.max(max, ScaleManager.getPhysicalReachAU(obj)),
      0.1
    );

    return {
      planetaryObjects: planetary,
      shellBasisDistance: shellBasis,
      absoluteMaxDistance: absMax,
      visibleMaxDistance: visMax,
    };
  }, [activeSphere, viewMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderer =
      bookmarkBackgroundMode === 'dark'
        ? renderersRef.current!.dark
        : renderersRef.current!.light;

    renderer.render({
      ctx,
      width: canvas.width,
      height: canvas.height,
      showShell: bookmarkShowShell,
      showDistance: bookmarkShowDistance,
      activeSphere,
      planetaryObjects,
      shellBasisDistance,
      absoluteMaxDistance,
      visibleMaxDistance,
    });
  }, [
    activeSphere,
    bookmarkBackgroundMode,
    bookmarkShowShell,
    bookmarkShowDistance,
    planetaryObjects,
    shellBasisDistance,
    absoluteMaxDistance,
    visibleMaxDistance,
    fontsLoaded,
  ]);

  const handleExport = async () => {
    const exportWidth = 900;
    const exportHeight = 3300;

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = exportWidth;
    exportCanvas.height = exportHeight;

    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    const renderer =
      bookmarkBackgroundMode === 'dark'
        ? renderersRef.current!.dark
        : renderersRef.current!.light;

    renderer.render({
      ctx,
      width: exportWidth,
      height: exportHeight,
      showShell: bookmarkShowShell,
      showDistance: bookmarkShowDistance,
      activeSphere,
      planetaryObjects,
      shellBasisDistance,
      absoluteMaxDistance,
      visibleMaxDistance,
    });

    const dataUrl = exportCanvas.toDataURL('image/png');
    const defaultName = `${activeSphere?.sphereName.toLowerCase().replace(/[^a-z0-9]/g, '_')}_bookmark.png`;

    await saveCanvasExport(dataUrl, defaultName, 'Bookmark', setToastMessage);
  };

  useImperativeHandle(ref, () => ({
    handleExport,
  }));

  return (
    <div className="bookmark-canvas-wrapper">
      <canvas ref={canvasRef} width={300} height={900} className="bookmark-canvas" />
    </div>
  );
});
