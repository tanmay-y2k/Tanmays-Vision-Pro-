import React, { Suspense, useEffect, useRef } from 'react';
import { getStrings } from '../core/i18n';
import { SpatialWindow, store, useStore } from '../core/store';
import { getAppComponent } from '../launcher/appRegistry';
import { computeDepthTransform } from './depth';
import { windowManager } from './windowManager';

interface SpatialWindowViewProps {
  win: SpatialWindow;
  eyeSign?: -1 | 0 | 1;
  interactive?: boolean;
  onDragStateChange?: (dragging: boolean) => void;
}

export const SpatialWindowView: React.FC<SpatialWindowViewProps> = ({
  win,
  eyeSign = 0,
  interactive = true,
  onDragStateChange,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const lang = useStore((s) => s.settings.language);
  const strings = getStrings(lang);
  const AppComp = getAppComponent(win.appId);

  const dragStartRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const resizeStartRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origW: number;
    origH: number;
  } | null>(null);

  useEffect(() => {
    const applyTransform = () => {
      const el = ref.current;
      if (!el) return;
      const state = store.getState();
      const { scale, parallaxX, parallaxY } = computeDepthTransform(
        win.z,
        state.headPose,
        eyeSign,
        state.settings.ipd
      );
      if (win.maximized) {
        el.style.transform = `translate3d(${parallaxX * 0.25}px, ${parallaxY * 0.25}px, 0) scale(1)`;
      } else {
        el.style.transform = `translate3d(${win.x + parallaxX}px, ${win.y + parallaxY}px, 0) scale(${scale})`;
      }
    };
    applyTransform();
    return store.subscribeFrame(applyTransform);
  }, [win.x, win.y, win.z, win.maximized, eyeSign]);

  if (win.minimized) return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 400;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 760;
  const width = win.maximized ? Math.max(260, vw - 24) : win.w;
  const height = win.maximized ? Math.max(220, vh - 120) : win.h;

  const title = strings.apps[win.appId];

  return (
    <div
      ref={ref}
      data-window-id={win.id}
      onPointerDown={() => {
        if (interactive) windowManager.focusWindow(win.id);
      }}
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        marginLeft: -width / 2,
        marginTop: -height / 2,
        width,
        height,
        zIndex: win.zIndex,
        backgroundColor: 'rgba(0, 0, 0, 0.92)',
        border: win.focused
          ? '1px solid rgba(255, 255, 255, 0.62)'
          : '1px solid rgba(255, 255, 255, 0.2)',
        borderRadius: 14,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        boxShadow: win.focused ? '0 12px 36px rgba(0,0,0,0.85)' : '0 4px 18px rgba(0,0,0,0.65)',
        willChange: 'transform',
        pointerEvents: interactive ? 'auto' : 'none',
      }}
    >
      {/* Title / Drag Bar */}
      <div
        data-window-drag={win.id}
        onPointerDown={(e) => {
          if (!interactive || win.maximized) return;
          if ((e.target as HTMLElement).closest('button')) return;
          e.stopPropagation();
          windowManager.focusWindow(win.id);
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          dragStartRef.current = {
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            origX: win.x,
            origY: win.y,
          };
          onDragStateChange?.(true);
        }}
        onPointerMove={(e) => {
          const d = dragStartRef.current;
          if (!d || d.pointerId !== e.pointerId) return;
          windowManager.moveWindow(
            win.id,
            d.origX + (e.clientX - d.startX),
            d.origY + (e.clientY - d.startY),
            false
          );
        }}
        onPointerUp={(e) => {
          const d = dragStartRef.current;
          if (!d || d.pointerId !== e.pointerId) return;
          windowManager.moveWindow(
            win.id,
            d.origX + (e.clientX - d.startX),
            d.origY + (e.clientY - d.startY),
            true
          );
          dragStartRef.current = null;
          onDragStateChange?.(false);
        }}
        onPointerCancel={() => {
          dragStartRef.current = null;
          onDragStateChange?.(false);
        }}
        style={{
          height: 38,
          minHeight: 38,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 6px 0 12px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.14)',
          cursor: 'grab',
          touchAction: 'none',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 12,
            letterSpacing: '0.04em',
            fontWeight: 500,
            color: win.focused ? '#ffffff' : 'rgba(255,255,255,0.68)',
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              backgroundColor: win.focused ? '#ffffff' : 'rgba(255,255,255,0.3)',
            }}
          />
          <span>{title}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <button
            data-spatial-clickable="true"
            aria-label={strings.minimize}
            onClick={(e) => {
              e.stopPropagation();
              windowManager.minimizeWindow(win.id);
            }}
            style={winCtrlBtnStyle}
          >
            –
          </button>
          <button
            data-spatial-clickable="true"
            aria-label={strings.maximize}
            onClick={(e) => {
              e.stopPropagation();
              windowManager.toggleMaximize(win.id);
            }}
            style={winCtrlBtnStyle}
          >
            □
          </button>
          <button
            data-spatial-clickable="true"
            aria-label={strings.close}
            onClick={(e) => {
              e.stopPropagation();
              windowManager.closeWindow(win.id);
            }}
            style={winCtrlBtnStyle}
          >
            ×
          </button>
        </div>
      </div>

      {/* App Content */}
      <div
        data-spatial-scroll="true"
        style={{
          flex: 1,
          minHeight: 0,
          overflow: 'auto',
          position: 'relative',
          touchAction: 'auto',
        }}
      >
        <Suspense
          fallback={
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
                color: 'rgba(255,255,255,0.5)',
                fontSize: 12,
              }}
            >
              …
            </div>
          }
        >
          <AppComp windowId={win.id} focused={win.focused} />
        </Suspense>
      </div>

      {/* Bottom-Right Resize Handle */}
      {!win.maximized && interactive && (
        <div
          data-window-resize={win.id}
          onPointerDown={(e) => {
            e.stopPropagation();
            windowManager.focusWindow(win.id);
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            resizeStartRef.current = {
              pointerId: e.pointerId,
              startX: e.clientX,
              startY: e.clientY,
              origW: win.w,
              origH: win.h,
            };
          }}
          onPointerMove={(e) => {
            const r = resizeStartRef.current;
            if (!r || r.pointerId !== e.pointerId) return;
            windowManager.resizeWindow(
              win.id,
              r.origW + (e.clientX - r.startX) * 2,
              r.origH + (e.clientY - r.startY) * 2,
              false
            );
          }}
          onPointerUp={(e) => {
            const r = resizeStartRef.current;
            if (!r || r.pointerId !== e.pointerId) return;
            windowManager.resizeWindow(
              win.id,
              r.origW + (e.clientX - r.startX) * 2,
              r.origH + (e.clientY - r.startY) * 2,
              true
            );
            resizeStartRef.current = null;
          }}
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            width: 28,
            height: 28,
            cursor: 'nwse-resize',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'flex-end',
            padding: 6,
            touchAction: 'none',
          }}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <path d="M9 1L1 9M9 5L5 9" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
          </svg>
        </div>
      )}
    </div>
  );
};

const winCtrlBtnStyle: React.CSSProperties = {
  width: 32,
  height: 30,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  border: 'none',
  background: 'transparent',
  color: 'rgba(255,255,255,0.82)',
  fontSize: 15,
  borderRadius: 6,
};
