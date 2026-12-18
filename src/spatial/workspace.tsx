import React, { useEffect, useRef, useState } from 'react';
import { getStrings } from '../core/i18n';
import { store, useStore } from '../core/store';
import { gestureBus } from '../gestures/events';
import { gyroTracker } from '../sensors/gyro';
import { SpatialWindowView } from './window';
import { windowManager } from './windowManager';

function findWindowIdAt(nx: number, ny: number): string | null {
  const px = nx * window.innerWidth;
  const py = ny * window.innerHeight;
  const el = document.elementFromPoint(px, py) as HTMLElement | null;
  const winEl = el?.closest('[data-window-id]') as HTMLElement | null;
  return winEl?.dataset.windowId ?? null;
}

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
    origZ: number;
    origW: number;
    origH: number;
    startNx: number;
    startNy: number;
    startHandSize: number;
    lastRect: { x: number; y: number; z: number; w: number; h: number };
  } | null>(null);

  const twoHandRef = useRef<{
    windowId: string;
    lastRect: { x: number; y: number; z: number; w: number; h: number };
  } | null>(null);

  // Ref-driven hover highlight (zero React re-renders)
  useEffect(() => {
    return store.subscribeFrame((s) => {
      if (!s.hand.present || s.vrMode) {
        store.setHoveredWindowDirect(null);
        return;
      }
      const hovered = findWindowIdAt(s.hand.cursor.x, s.hand.cursor.y);
      store.setHoveredWindowDirect(hovered);
    });
  }, []);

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
      gestureBus.on('dragStart', ({ x, y, handSize }) => {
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
          origZ: win.z,
          origW: win.w,
          origH: win.h,
          startNx: x,
          startNy: y,
          startHandSize: Math.max(0.05, handSize),
          lastRect: { x: win.x, y: win.y, z: win.z, w: win.w, h: win.h },
        };
      }),
      gestureBus.on('dragMove', ({ x, y, handSize }) => {
        const g = gestureDragRef.current;
        if (!g) return;
        const dxPx = (x - g.startNx) * window.innerWidth;
        const dyPx = (y - g.startNy) * window.innerHeight;
        // Push/pull scaling based on relative hand size change
        const sizeRatio = handSize / g.startHandSize;
        const depthDelta = Math.max(-0.22, Math.min(0.22, (sizeRatio - 1) * 0.45));
        const pushScale = 1 + depthDelta;

        if (g.mode === 'window') {
          const nextW = Math.max(240, Math.min(860, g.origW * pushScale));
          const nextH = Math.max(190, Math.min(720, g.origH * pushScale));
          const nextZ = Math.max(-140, Math.min(140, g.origZ + depthDelta * 220));
          const rect = {
            x: g.origX + dxPx,
            y: g.origY + dyPx,
            z: nextZ,
            w: nextW,
            h: nextH,
            resizing: Math.abs(depthDelta) > 0.04,
          };
          g.lastRect = rect;
          store.setLiveWindowOverride(g.windowId, rect);
        } else if (g.mode === 'resize') {
          const nw = Math.max(240, Math.min(860, g.origW + dxPx * 2));
          const nh = Math.max(190, Math.min(720, g.origH + dyPx * 2));
          const rect = {
            x: g.origX,
            y: g.origY,
            z: g.origZ,
            w: nw,
            h: nh,
            resizing: true,
          };
          g.lastRect = rect;
          store.setLiveWindowOverride(g.windowId, rect);
        }
      }),
      gestureBus.on('dragEnd', () => {
        const g = gestureDragRef.current;
        if (g) {
          store.setLiveWindowOverride(g.windowId, null);
          windowManager.commitWindowRect(g.windowId, g.lastRect);
          gestureDragRef.current = null;
          setShowSnapGrid(false);
        }
      }),
      gestureBus.on('twoHandZoom', ({ p1, p2, scaleDelta }) => {
        const w1 = findWindowIdAt(p1.x, p1.y);
        const w2 = findWindowIdAt(p2.x, p2.y);
        const targetId =
          w1 && w2 && w1 === w2
            ? w1
            : twoHandRef.current?.windowId ??
              (w1 && w1 === store.getState().focusedWindowId ? w1 : null) ??
              (w2 && w2 === store.getState().focusedWindowId ? w2 : null) ??
              store.getState().focusedWindowId;
        if (!targetId) return;

        if (!twoHandRef.current || twoHandRef.current.windowId !== targetId) {
          const win = store.getState().windows.find((w) => w.id === targetId);
          if (!win || win.minimized) return;
          windowManager.focusWindow(targetId);
          twoHandRef.current = {
            windowId: targetId,
            lastRect: { x: win.x, y: win.y, z: win.z, w: win.w, h: win.h },
          };
        }

        const cur = twoHandRef.current.lastRect;
        const nextW = Math.max(240, Math.min(860, cur.w + scaleDelta * 520));
        const nextH = Math.max(190, Math.min(720, cur.h + scaleDelta * 440));
        const nextZ = Math.max(-140, Math.min(140, cur.z + scaleDelta * 160));
        const nextRect = { x: cur.x, y: cur.y, z: nextZ, w: nextW, h: nextH, resizing: true };
        twoHandRef.current.lastRect = nextRect;
        store.setLiveWindowOverride(targetId, nextRect);
      }),
      gestureBus.on('twoHandZoomEnd', () => {
        if (twoHandRef.current) {
          const { windowId, lastRect } = twoHandRef.current;
          store.setLiveWindowOverride(windowId, null);
          windowManager.commitWindowRect(windowId, lastRect);
          twoHandRef.current = null;
        }
      }),
      gestureBus.on('toggleLauncher', () => {
        const next = !store.getState().launcherOpen;
        store.setState({ launcherOpen: next });
      }),
      gestureBus.on('closeWindow', ({ x, y }) => {
        const targetId = findWindowIdAt(x, y) ?? store.getState().focusedWindowId;
        if (targetId) {
          windowManager.closeWindow(targetId);
          store.showToast(getStrings(store.getState().settings.language).close);
        }
      }),
      gestureBus.on('minimizeWindow', ({ x, y }) => {
        const targetId = findWindowIdAt(x, y) ?? store.getState().focusedWindowId;
        if (targetId) {
          windowManager.minimizeWindow(targetId);
          store.showToast(getStrings(store.getState().settings.language).minimize);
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
