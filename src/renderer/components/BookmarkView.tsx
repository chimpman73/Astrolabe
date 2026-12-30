import React, { useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useSystemStore } from '../store/useSystemStore';
import { BookmarkCanvas, BookmarkCanvasHandle } from './BookmarkCanvas';
import { PanelHeader } from './common/PanelHeader';

interface BookmarkViewProps {
  onCollapse?: () => void;
}

export const BookmarkView: React.FC<BookmarkViewProps> = ({ onCollapse }) => {
  const {
    bookmarkBackgroundMode,
    bookmarkShowShell,
    bookmarkShowDistance,
    setBookmarkBackgroundMode,
    setBookmarkShowShell,
    setBookmarkShowDistance,
  } = useSystemStore(
    useShallow((s) => ({
      bookmarkBackgroundMode: s.bookmarkBackgroundMode,
      bookmarkShowShell: s.bookmarkShowShell,
      bookmarkShowDistance: s.bookmarkShowDistance,
      setBookmarkBackgroundMode: s.setBookmarkBackgroundMode,
      setBookmarkShowShell: s.setBookmarkShowShell,
      setBookmarkShowDistance: s.setBookmarkShowDistance,
    }))
  );

  const canvasRef = useRef<BookmarkCanvasHandle>(null);

  return (
    <div className="bookmark-view-content">
      <PanelHeader
        title="Bookmark"
        onCollapse={onCollapse}
        collapseTitle="Collapse Bookmark Panel"
        actions={
          <div className="compact-toolbar">
            <button
              type="button"
              onClick={() => setBookmarkBackgroundMode(bookmarkBackgroundMode === 'light' ? 'dark' : 'light')}
              className="compact-toggle-btn scroll-border"
              title="Toggle Light/Dark Background"
            >
              {bookmarkBackgroundMode.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={() => setBookmarkShowShell(!bookmarkShowShell)}
              className="compact-toggle-btn scroll-border"
              title="Toggle Shell Outline"
            >
              {bookmarkShowShell ? 'SHELL' : 'NOSHELL'}
            </button>
            <button
              type="button"
              onClick={() => setBookmarkShowDistance(!bookmarkShowDistance)}
              className="compact-toggle-btn scroll-border"
              title="Toggle Distance Labels"
            >
              {bookmarkShowDistance ? 'DIST' : 'NODIST'}
            </button>
            <button
              type="button"
              onClick={() => canvasRef.current?.handleExport()}
              className="compact-export-btn"
              title="Export 300 DPI PNG"
            >
              EXP
            </button>
          </div>
        }
      />

      <div className="bookmark-canvas-container">
        <BookmarkCanvas ref={canvasRef} />
      </div>
    </div>
  );
};
