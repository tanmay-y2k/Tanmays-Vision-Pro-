import React, { useEffect, useRef, useState } from 'react';
import { getStrings } from '../../core/i18n';
import { sharedLoop } from '../../core/loop';
import { storage } from '../../core/storage';
import { useStore } from '../../core/store';
import { gestureBus } from '../../gestures/events';

interface Props {
  focused: boolean;
}

export const FlappyHandGame: React.FC<Props> = ({ focused }) => {
  const lang = useStore((s) => s.settings.language);
  const strings = getStrings(lang);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => storage.get<number>('flappy_best', 0));
  const [dead, setDead] = useState(false);
  const [runId, setRunId] = useState(0);

  const flapImpulseRef = useRef(false);

  useEffect(() => {
    return gestureBus.on('tap', () => {
      if (focused) flapImpulseRef.current = true;
    });
  }, [focused]);

  useEffect(() => {
    const W = 260;
    const H = 210;
    let birdY = H / 2;
    let birdV = 0;
    let curScore = 0;
    let isDead = false;
    setScore(0);
    setDead(false);

    const pipes = [
      { x: W + 20, gapY: 85, scored: false },
      { x: W + 160, gapY: 120, scored: false },
    ];

    return sharedLoop.subscribe(() => {
      if (!focused || document.hidden || isDead) return;
      const ctx = canvasRef.current?.getContext('2d');
      if (!ctx) return;

      if (flapImpulseRef.current) {
        birdV = -4.2;
        flapImpulseRef.current = false;
      }

      birdV += 0.22;
      birdY += birdV;

      if (birdY < 6 || birdY > H - 6) {
        isDead = true;
        setDead(true);
      }

      for (const p of pipes) {
        p.x -= 1.8;
        if (p.x < -30) {
          p.x = W + 30;
          p.gapY = 55 + Math.random() * 95;
          p.scored = false;
        }
        if (!p.scored && p.x + 24 < 60) {
          p.scored = true;
          curScore += 1;
          setScore(curScore);
          setBest((prev) => {
            const next = Math.max(prev, curScore);
            storage.set('flappy_best', next);
            return next;
          });
        }

        if (60 + 6 > p.x && 60 - 6 < p.x + 24) {
          if (birdY - 6 < p.gapY - 34 || birdY + 6 > p.gapY + 34) {
            isDead = true;
            setDead(true);
          }
        }
      }

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      for (const p of pipes) {
        ctx.strokeRect(p.x, 0, 24, p.gapY - 34);
        ctx.strokeRect(p.x, p.gapY + 34, 24, H - (p.gapY + 34));
      }

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(60, birdY, 6, 0, Math.PI * 2);
      ctx.fill();
    });
  }, [focused, runId]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', fontSize: 11 }}>
        <span>
          {strings.games.score}: {score}
        </span>
        <span>
          {strings.games.highScore}: {best}
        </span>
      </div>
      <canvas
        ref={canvasRef}
        width={260}
        height={210}
        onPointerDown={() => {
          flapImpulseRef.current = true;
        }}
        style={{
          width: '100%',
          maxWidth: 280,
          height: 200,
          borderRadius: 10,
          border: '1px solid rgba(255,255,255,0.25)',
        }}
      />
      <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>
        {!focused ? strings.games.paused : strings.games.flapHint}
      </div>
      {dead && (
        <button
          data-spatial-clickable="true"
          onClick={() => setRunId((n) => n + 1)}
          style={{ minHeight: 32, padding: '0 12px', borderRadius: 8, fontSize: 11 }}
        >
          {strings.games.restart}
        </button>
      )}
    </div>
  );
};
