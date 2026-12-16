import React, { useEffect, useRef, useState } from 'react';
import { Minus, Square, Copy, X } from 'lucide-react';
import { WindowId, WindowState } from '../types/os';
import { useLanguage } from '../i18n/LanguageContext';
import { WINDOW_TITLES } from '../i18n/translations';
import { DesktopIconGraphic } from './DesktopIconsSvg';

interface WindowFrameProps {
  windowState: WindowState;
  isFocused: boolean;
  onFocus: (id: WindowId) => void;
  onMinimize: (id: WindowId) => void;
  onToggleMaximize: (id: WindowId) => void;
  onClose: (id: WindowId) => void;
  onMove: (id: WindowId, pos: { x: number; y: number }) => void;
  onResize: (id: WindowId, size: { width: number; height: number }) => void;
  children: React.ReactNode;
}

export const WindowFrame: React.FC<WindowFrameProps> = ({
  windowState,
  isFocused,
  onFocus,
  onMinimize,
  onToggleMaximize,
  onClose,
  onMove,
  onResize,
  children,
}) => {
  const { lang, t } = useLanguage();
  const title = WINDOW_TITLES[lang][windowState.id];
  const dragOffset = useRef<{ x: number; y: number } | null>(null);
  const resizeStart = useRef<{
    pointerX: number;
    pointerY: number;
    width: number;
    height: number;
  } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);

  useEffect(() => {
    if (!dragging) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!dragOffset.current) return;
      const maxX = Math.max(0, window.innerWidth - 180);
      const maxY = Math.max(0, window.innerHeight - 90);
      const nextX = Math.min(maxX, Math.max(-80, e.clientX - dragOffset.current.x));
      const nextY = Math.min(maxY, Math.max(0, e.clientY - dragOffset.current.y));
      onMove(windowState.id, { x: nextX, y: nextY });
    };

    const handlePointerUp = () => {
      dragOffset.current = null;
      setDragging(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dragging, onMove, windowState.id]);

  useEffect(() => {
    if (!resizing) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!resizeStart.current) return;
      const dx = e.clientX - resizeStart.current.pointerX;
      const dy = e.clientY - resizeStart.current.pointerY;
      const maxWidth = Math.max(320, window.innerWidth - Math.max(0, windowState.position.x));
      const maxHeight = Math.max(240, window.innerHeight - 42 - Math.max(0, windowState.position.y));
      const nextWidth = Math.min(maxWidth, Math.max(320, resizeStart.current.width + dx));
      const nextHeight = Math.min(maxHeight, Math.max(240, resizeStart.current.height + dy));
      onResize(windowState.id, { width: nextWidth, height: nextHeight });
    };

    const handlePointerUp = () => {
      resizeStart.current = null;
      setResizing(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [resizing, onResize, windowState.id, windowState.position.x, windowState.position.y]);

  if (!windowState.isOpen || windowState.isMinimized) {
    return null;
  }

  const handleTitlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    onFocus(windowState.id);
    if (windowState.isMaximized || window.innerWidth <= 768) return;
    dragOffset.current = {
      x: e.clientX - windowState.position.x,
      y: e.clientY - windowState.position.y,
    };
    setDragging(true);
  };

  const handleResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    onFocus(windowState.id);
    if (windowState.isMaximized || window.innerWidth <= 768) return;
    resizeStart.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      width: windowState.size.width,
      height: windowState.size.height,
    };
    setResizing(true);
  };

  return (
    <section
      className={`os-window ${isFocused ? 'focused' : 'inactive'} ${
        windowState.isMaximized ? 'maximized' : ''
      }`}
      style={{
        left: windowState.position.x,
        top: windowState.position.y,
        width: windowState.size.width,
        height: windowState.size.height,
        zIndex: windowState.zIndex,
      }}
      onPointerDown={() => {
        if (!isFocused) onFocus(windowState.id);
      }}
      role="dialog"
      aria-label={title}
    >
      <div
        className="window-titlebar"
        onPointerDown={handleTitlePointerDown}
        onDoubleClick={() => onToggleMaximize(windowState.id)}
      >
        <div className="window-title-left">
          <span className="window-title-icon" aria-hidden="true">
            <DesktopIconGraphic id={windowState.id} size={18} />
          </span>
          <span className="window-title-text">{title}</span>
        </div>

        <div className="window-controls">
          <button
            type="button"
            className="win-ctrl-btn"
            onClick={() => onMinimize(windowState.id)}
            aria-label={t.windowControls.minimize}
            title={t.windowControls.minimize}
          >
            <Minus size={13} strokeWidth={2.6} />
          </button>

          <button
            type="button"
            className="win-ctrl-btn"
            onClick={() => onToggleMaximize(windowState.id)}
            aria-label={
              windowState.isMaximized
                ? t.windowControls.restore
                : t.windowControls.maximize
            }
            title={
              windowState.isMaximized
                ? t.windowControls.restore
                : t.windowControls.maximize
            }
          >
            {windowState.isMaximized ? (
              <Copy size={11} strokeWidth={2.4} />
            ) : (
              <Square size={11} strokeWidth={2.4} />
            )}
          </button>

          <button
            type="button"
            className="win-ctrl-btn close-btn"
            onClick={() => onClose(windowState.id)}
            aria-label={t.windowControls.close}
            title={t.windowControls.close}
          >
            <X size={13} strokeWidth={2.8} />
          </button>
        </div>
      </div>

      <div className="window-menubar">
        <span>
          <strong>Glauco OS</strong> // {windowState.id}.exe
        </span>
        <span>{lang === 'pt-BR' ? 'Sessão Verificada · HTTPS/CSP' : 'Verified Session · HTTPS/CSP'}</span>
      </div>

      <div className="window-content">{children}</div>

      <div className="window-statusbar">
        <span>{title}</span>
        <span>Glauco Guedes de Lima Sobrinho</span>
      </div>

      {!windowState.isMaximized && (
        <div
          className="window-resize-handle"
          onPointerDown={handleResizePointerDown}
          title={lang === 'pt-BR' ? 'Redimensionar janela' : 'Resize window'}
          aria-hidden="true"
        />
      )}
    </section>
  );
};
