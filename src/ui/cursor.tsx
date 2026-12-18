import React, { useEffect, useRef } from 'react';
import { getStrings } from '../core/i18n';
import { store, useStore } from '../core/store';

export const HandCursorOverlay: React.FC = () => {
  const vrMode = useStore((s) => s.vrMode);
  const lang = useStore((s) => s.settings.language);
  const primaryRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<SVGCircleElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);
  const secondRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const CIRCUMFERENCE = 2 * Math.PI * 14;
    const strings = getStrings(lang);

    const update = () => {
      const state = store.getState();
      const el = primaryRef.current;
      if (!el) return;

      if (!state.hand.present || state.vrMode) {
        el.style.opacity = '0';
      } else {
        el.style.opacity = '1';
        const px = state.hand.cursor.x * window.innerWidth;
        const py = state.hand.cursor.y * window.innerHeight;
        const scale = 1 - state.hand.pinchStrength * 0.35;
        el.style.transform = `translate3d(${px}px, ${py}px, 0) scale(${scale})`;

        if (ringRef.current) {
          // Show fist close confirmation ring (0.5s) or dwell progress ring (1.2s)
          const progress =
            state.hand.fistProgress > 0
              ? state.hand.fistProgress
              : state.hand.dwellProgress;
          const offset = CIRCUMFERENCE * (1 - progress);
          ringRef.current.style.strokeDashoffset = `${offset}`;
          ringRef.current.style.stroke =
            state.hand.fistProgress > 0 ? '#ffffff' : '#8fe3ff';
        }
        if (dotRef.current) {
          dotRef.current.style.backgroundColor =
            state.hand.pinchStrength > 0.65 ? '#8fe3ff' : 'rgba(143, 227, 255, 0.38)';
        }
        if (labelRef.current) {
          const g = state.hand.gesture;
          if (g && g !== 'none') {
            labelRef.current.style.display = 'block';
            labelRef.current.textContent = strings.gestures[g] ?? g;
          } else {
            labelRef.current.style.display = 'none';
          }
        }
      }

      const el2 = secondRef.current;
      if (el2) {
        if (!state.secondHand.present || state.vrMode) {
          el2.style.opacity = '0';
        } else {
          el2.style.opacity = '0.85';
          const px2 = state.secondHand.cursor.x * window.innerWidth;
          const py2 = state.secondHand.cursor.y * window.innerHeight;
          el2.style.transform = `translate3d(${px2}px, ${py2}px, 0)`;
        }
      }
    };

    update();
    return store.subscribeFrame(update);
  }, [lang]);

  if (vrMode) return null;

  const CIRC = 2 * Math.PI * 14;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 2147483002,
      }}
    >
      {/* Primary Hand Cursor - sole #8fe3ff cyan accent */}
      <div
        ref={primaryRef}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 34,
          height: 34,
          marginLeft: -17,
          marginTop: -17,
          opacity: 0,
          willChange: 'transform',
        }}
      >
        <svg width="34" height="34" viewBox="0 0 34 34">
          <circle
            cx="17"
            cy="17"
            r="14"
            fill="none"
            stroke="rgba(143, 227, 255, 0.25)"
            strokeWidth="1.5"
          />
          <circle
            ref={ringRef}
            cx="17"
            cy="17"
            r="14"
            fill="none"
            stroke="#8fe3ff"
            strokeWidth="2.2"
            strokeDasharray={CIRC}
            strokeDashoffset={CIRC}
            transform="rotate(-90 17 17)"
          />
        </svg>
        <div
          ref={dotRef}
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: 8,
            height: 8,
            marginLeft: -4,
            marginTop: -4,
            borderRadius: '50%',
            border: '1.5px solid #8fe3ff',
            backgroundColor: 'rgba(143, 227, 255, 0.38)',
          }}
        />
        {/* Active gesture name small label */}
        <div
          ref={labelRef}
          style={{
            display: 'none',
            position: 'absolute',
            left: 38,
            top: 8,
            padding: '2px 6px',
            borderRadius: 6,
            backgroundColor: 'rgba(0, 0, 0, 0.88)',
            border: '1px solid rgba(255, 255, 255, 0.25)',
            color: '#ffffff',
            fontSize: 10,
            whiteSpace: 'nowrap',
            letterSpacing: '0.02em',
          }}
        />
      </div>

      {/* Secondary Hand Cursor */}
      <div
        ref={secondRef}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 22,
          height: 22,
          marginLeft: -11,
          marginTop: -11,
          borderRadius: '50%',
          border: '1.5px solid #8fe3ff',
          backgroundColor: 'rgba(143, 227, 255, 0.16)',
          opacity: 0,
          willChange: 'transform',
        }}
      />
    </div>
  );
};
