import React, { useEffect, useRef, useState } from 'react';
import { getStrings } from '../../core/i18n';
import { sharedLoop } from '../../core/loop';
import { storage } from '../../core/storage';
import { store, useStore } from '../../core/store';

interface Props {
  focused: boolean;
}

export const BreakoutGame: React.FC<Props> = ({ focused }) => {
  const lang = useStore((s) => s.settings.language);
  const strings = getStrings(lang);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => storage.get<number>('breakout_best', 0));
  const [dead, setDead] = useState(false);
  const [runId, setRunId] = useState(0);

  const paddleXRef = useRef(120);

  useEffect(() => {
    const W = 260;
    const H = 210;
    const paddleW = 54;
    let bx = W / 2;
    let by = H - 36;
    let vx = 2.1;
    let vy = -2.2;
    let curScore = 0;
    let isDead = false;
    setScore(0);
    setDead(false);

    const bricks: { x: number; y: number; alive: boolean }[] = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 6; c++) {
        bricks.push({ x: 10 + c * 41, y: 16 + r * 18, alive: true });
      }
    }

    return sharedLoop.subscribe(() => {
      if (!focused || document.hidden || isDead) return;
      const c = canvasRef.current;
      const ctx = c?.getContext('2d');
      if (!c || !ctx) return;

      const s = store.getState();
      if (s.hand.present) {
        const rect = c.getBoundingClientRect();
        const rel = (s.hand.cursor.x * window.innerWidth - rect.left) / Math.max(1, rect.width);
        if (rel >= -0.2 && rel <= 1.2) {
          paddleXRef.current = Math.max(paddleW / 2, Math.min(W - paddleW / 2, rel * W));
        }
      }

      bx += vx;
      by += vy;
      if (bx <= 5 || bx >= W - 5) vx = -vx;
      if (by <= 5) vy = -vy;

      // Paddle bounce
      if (
        by >= H - 20 &&
        by <= H - 12 &&
        vy > 0 &&
        Math.abs(bx - paddleXRef.current) <= paddleW / 2 + 4
      ) {
        vy = -Math.abs(vy);
        vx += (bx - paddleXRef.current) * 0.04;
      }

      if (by > H + 6) {
        isDead = true;
        setDead(true);
      }

      for (const b of bricks) {
        if (!b.alive) continue;
        if (bx >= b.x && bx <= b.x + 36 && by >= b.y && by <= b.y + 12) {
          b.alive = false;
          vy = -vy;
          curScore += 10;
          setScore(curScore);
          setBest((prev) => {
            const next = Math.max(prev, curScore);
            storage.set('breakout_best', next);
            return next;
          });
          break;
        }
      }

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (const b of bricks) {
        if (!b.alive) continue;
        ctx.fillRect(b.x, b.y, 36, 12);
        ctx.strokeRect(b.x, b.y, 36, 12);
      }

      // Paddle
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(paddleXRef.current - paddleW / 2, H - 16, paddleW, 6);

      // Ball
      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, Math.PI * 2);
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
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * 260;
          paddleXRef.current = Math.max(27, Math.min(233, x));
        }}
        style={{
          width: '100%',
          maxWidth: 280,
          height: 200,
          borderRadius: 10,
          border: '1px solid rgba(255,255,255,0.25)',
          touchAction: 'none',
        }}
      />
      {!focused && (
        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>{strings.games.paused}</div>
      )}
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
