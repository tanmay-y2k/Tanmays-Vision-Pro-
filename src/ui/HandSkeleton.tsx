import React, { useEffect, useRef } from 'react';
import { cameraManager } from '../camera/camera';
import { getStrings } from '../core/i18n';
import { HandState, store } from '../core/store';
import { mapLandmarkToScreen } from '../gestures/classifier';

const HAND_CONNECTIONS: ReadonlyArray<readonly [number, number]> = [
  // Thumb: 0-1-2-3-4
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  // Index: 0-5-6-7-8
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  // Middle: 5-9-10-11-12
  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  // Ring: 9-13-14-15-16
  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  // Pinky & palm base: 13-17-18-19-20, 0-17
  [13, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [0, 17],
];

const FINGERTIPS = new Set([4, 8, 12, 16, 20]);

export const HandSkeleton: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(2, window.devicePixelRatio || 1);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const drawSingleHand = (
      hand: HandState,
      vw: number,
      vh: number,
      mirrorX: boolean,
      eyeOffsetX: number,
      eyeScaleX: number,
      lang: 'en' | 'hi'
    ) => {
      if (!hand.present || hand.landmarks.length < 21) return;

      const pts = hand.landmarks.map((lm) => {
        const mapped = mapLandmarkToScreen(lm.x, lm.y, vw, vh, mirrorX);
        return {
          x: mapped.x * width * eyeScaleX + eyeOffsetX,
          y: mapped.y * height,
        };
      });

      const activeGesture = hand.gesture !== 'none' && hand.gesture !== 'point';
      const lineColor = activeGesture ? '#8fe3ff' : '#ffffff';

      // Bones
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < HAND_CONNECTIONS.length; i++) {
        const [a, b] = HAND_CONNECTIONS[i];
        ctx.moveTo(pts[a].x, pts[a].y);
        ctx.lineTo(pts[b].x, pts[b].y);
      }
      ctx.stroke();

      // Joints & fingertips
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const isTip = FINGERTIPS.has(i);
        ctx.fillStyle = activeGesture || isTip ? '#8fe3ff' : '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, isTip ? 4.2 : 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Active gesture label next to wrist (landmark 0)
      if (activeGesture) {
        const strings = getStrings(lang);
        const label = strings.gestures[hand.gesture] ?? hand.gesture;
        const wrist = pts[0];
        ctx.font = '600 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        const textW = ctx.measureText(label).width;
        const bx = Math.min(width - textW - 16, Math.max(6, wrist.x + 10));
        const by = Math.min(height - 24, Math.max(18, wrist.y + 4));

        ctx.fillStyle = 'rgba(0, 0, 0, 0.84)';
        ctx.fillRect(bx - 4, by - 12, textW + 8, 16);
        ctx.strokeStyle = 'rgba(143, 227, 255, 0.65)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx - 4, by - 12, textW + 8, 16);

        ctx.fillStyle = '#8fe3ff';
        ctx.fillText(label, bx, by);
      }
    };

    const draw = () => {
      const state = store.getState();
      ctx.clearRect(0, 0, width, height);

      if (!state.hand.present && !state.secondHand.present) {
        return;
      }

      const video = cameraManager.getVideoElement();
      const vw = video?.videoWidth || 640;
      const vh = video?.videoHeight || 480;
      const mirrorX = state.settings.cameraFacing === 'user';
      const lang = state.settings.language;

      if (state.vrMode) {
        drawSingleHand(state.hand, vw, vh, mirrorX, 0, 0.5, lang);
        drawSingleHand(state.secondHand, vw, vh, mirrorX, 0, 0.5, lang);
        drawSingleHand(state.hand, vw, vh, mirrorX, width * 0.5, 0.5, lang);
        drawSingleHand(state.secondHand, vw, vh, mirrorX, width * 0.5, 0.5, lang);
      } else {
        drawSingleHand(state.hand, vw, vh, mirrorX, 0, 1, lang);
        drawSingleHand(state.secondHand, vw, vh, mirrorX, 0, 1, lang);
      }
    };

    draw();
    const unsub = store.subscribeFrame(draw);

    return () => {
      unsub();
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 2147483000,
      }}
    />
  );
};
