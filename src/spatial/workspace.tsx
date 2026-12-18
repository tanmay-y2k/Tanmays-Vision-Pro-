import React, { useEffect, useRef, useState } from 'react';
import { getStrings } from '../core/i18n';
import { store, useStore } from '../core/store';
import { gestureBus } from '../gestures/events';
import { gyroTracker } from '../sensors/gyro';
import { SpatialWindowView } from './window';
import { windowManager } from './windowManager';

export const SpatialWorkspace: React.FC = () => {
  const windows = useStore((s) => s.windows);
  const lang = useStore((s) => s.settings.language);
  const vrMode = useStore((s) => s.vrMode);
  const [showSnapGrid, setShowSnapGrid] = useState(false);

  const panDragRef = useRef<{ pointerId: number; lastX: number; lastY: number } | null>(null);
  const gestureDragRef = useRef<{
    mode: 'window' | 'resize' | 'none';
    windowId: string;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    startNx: number;
    startNy: number;
  } | null>(null);

  useEffect(() => {
    const strings = getStrings(store.getState().settings.language);

    const clickAtNormalized = (nx: number, ny: number) => {
      const px = nx * window.innerWidth;
      const py = ny * window.innerHeight;
      const el = document.elementFromPoint(px, py) as HTMLElement | null;
      if (!el) return;

      const winEl = el.closest('[data-window-id]') as HTMLElement | null;
      if (winEl?.dataset.windowId) {
        windowManager.focusWindow(winEl.dataset.windowId);
      }

      const clickable = (el.closest('button, a, input, textarea, [data-spatial-clickable]') ||
        el) as HTMLElement;
      clickable.click?.();
      if (clickable instanceof HTMLInputElement || clickable instanceof HTMLTextAreaElement) {
        clickable.focus();
      }
    };

    const unsubs = [
      gestureBus.on('tap', ({ x, y }) => clickAtNormalized(x, y)),
      gestureBus.on('dwellClick', ({ x, y }) => clickAtNormalized(x, y)),
      gestureBus.on('dragStart', ({ x, y }) => {
        const px = x * window.innerWidth;
        const py = y * window.innerHeight;
        const el = document.elementFromPoint(px, py) as HTMLElement | null;
        const dragEl = el?.closest('[data-window-drag]') as HTMLElement | null;
        const resizeEl = el?.closest('[data-window-resize]') as HTMLElement | null;
        const winId = dragEl?.dataset.windowDrag || resizeEl?.dataset.windowResize;
        if (!winId) {
          gestureDragRef.current = null;
          return;
        }
        const win = store.getState().windows.find((w) => w.id === winId);
        if (!win) return;
        windowManager.focusWindow(winId);
        setShowSnapGrid(true);
        gestureDragRef.current = {
          mode: resizeEl ? 'resize' : 'window',
          windowId: winId,
          origX: win.x,
          origY: win.y,
          origW: win.w,
          origH: win.h,
          startNx: x,
          startNy: y,
        };
      }),
      gestureBus.on('dragMove', ({ x, y }) => {
        const g = gestureDragRef.current;
        if (!g) return;
        const dxPx = (x - g.startNx) * window.innerWidth;
        const dyPx = (y - g.startNy) * window.innerHeight;
        if (g.mode === 'window') {
          windowManager.moveWindow(g.windowId, g.origX + dxPx, g.origY + dyPx, false);
        } else if (g.mode === 'resize') {
          windowManager.resizeWindow(g.windowId, g.origW + dxPx * 2, g.origH + dyPx * 2, false);
        }
      }),
      gestureBus.on('dragEnd', () => {
        const g = gestureDragRef.current;
        if (g) {
          const win = store.getState().windows.find((w) => w.id === g.windowId);
          if (win && g.mode === 'window') {
            windowManager.moveWindow(win.id, win.x, win.y, true);
          } else if (win && g.mode === 'resize') {
            windowManager.resizeWindow(win.id, win.w, win.h, true);
          }
          gestureDragRef.current = null;
          setShowSnapGrid(false);
        }
      }),
      gestureBus.on('twoHandZoom', ({ scaleDelta }) => {
        windowManager.zoomFocusedWindow(scaleDelta);
      }),
      gestureBus.on('toggleLauncher', () => {
        const next = !store.getState().launcherOpen;
        store.setState({ launcherOpen: next });
      }),
      gestureBus.on('closeWindow', () => {
        if (windowManager.closeFocusedWindow()) {
          store.showToast(getStrings(store.getState().settings.language).close);
        }
      }),
      gestureBus.on('swipeWorkspace', ({ direction }) => {
        windowManager.cycleWindow(direction);
      }),
      gestureBus.on('scroll', ({ deltaY, x, y }) => {
        const px = x * window.innerWidth;
        const py = y * window.innerHeight;
        const el = document.elementFromPoint(px, py) as HTMLElement | null;
        const scrollContainer =
          (el?.closest('[data-spatial-scroll]') as HTMLElement | null) ||
          (document.querySelector(
            `[data-window-id="${store.getState().focusedWindowId}"] [data-spatial-scroll]`
          ) as HTMLElement | null);
        if (scrollContainer) {
          scrollContainer.scrollTop += deltaY;
        }
      }),
      gestureBus.on('confirm', () => {
        const active = document.activeElement as HTMLElement | null;
        if (active && typeof active.click === 'function') {
          active.click();
        }
        store.showToast('✓');
      }),
      gestureBus.on('togglePassthrough', () => {
        const cur = store.getState().settings.passthroughDim;
        const next = cur > 0.5 ? 0.25 : 0.78;
        store.updateSettings({ passthroughDim: next });
        store.showToast(`${strings.settings.passthroughDim}: ${Math.round(next * 100)}%`);
      }),
      gestureBus.on('recenter', () => {
        gyroTracker.recenter();
        store.showToast(getStrings(store.getState().settings.language).recenter);
      }),
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [lang]);

  if (vrMode) return null;

  return (
    <div
      onPointerDown={(e) => {
        // Background drag-to-pan fallback when no window handles it
        if (e.target !== e.currentTarget) return;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        panDragRef.current = { pointerId: e.pointerId, lastX: e.clientX, lastY: e.clientY };
      }}
      onPointerMove={(e) => {
        const p = panDragRef.current;
        if (!p || p.pointerId !== e.pointerId) return;
        gyroTracker.applyDragPan(e.clientX - p.lastX, e.clientY - p.lastY);
        p.lastX = e.clientX;
        p.lastY = e.clientY;
      }}
      onPointerUp={(e) => {
        if (panDragRef.current?.pointerId === e.pointerId) {
          panDragRef.current = null;
        }
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10,
        overflow: 'hidden',
        touchAction: 'none',
      }}
    >
      {/* Subtle 16px Snap Grid when dragging */}
      {showSnapGrid && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)',
            backgroundSize: '16px 16px',
            pointerEvents: 'none',
          }}
        />
      )}

      {windows.map((win) => (
        <SpatialWindowView
          key={win.id}
          win={win}
          onDragStateChange={setShowSnapGrid}
        />
      ))}
    </div>
  );
};
