import React, { useEffect, useRef, useState } from 'react';
import { getStrings } from '../../core/i18n';
import { storage } from '../../core/storage';
import { store, useStore } from '../../core/store';

interface Props {
  focused: boolean;
}

const GRID = 16;

export const SnakeGame: React.FC<Props> = ({ focused }) => {
  const lang = useStore((s) => s.settings.language);
  const strings = getStrings(lang);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => storage.get<number>('snake_best', 0));
  const [gameOver, setGameOver] = useState(false);

  const dirRef = useRef<{ x: number; y: number }>({ x: 1, y: 0 });
  const resetFlagRef = useRef(0);

  useEffect(() => {
    let snake = [
      { x: 6, y: 8 },
      { x: 5, y: 8 },
      { x: 4, y: 8 },
    ];
    let food = { x: 11, y: 8 };
    let curScore = 0;
    let dead = false;
    dirRef.current = { x: 1, y: 0 };
    setScore(0);
    setGameOver(false);

    const placeFood = () => {
      food = {
        x: Math.floor(Math.random() * GRID),
        y: Math.floor(Math.random() * GRID),
      };
    };

    const timer = window.setInterval(() => {
      if (!focused || document.hidden || dead) return;

      // Steer toward hand fingertip if hand present
      const s = store.getState();
      const c = canvasRef.current;
      if (s.hand.present && c) {
        const rect = c.getBoundingClientRect();
        const hx = ((s.hand.cursor.x * window.innerWidth - rect.left) / rect.width) * GRID;
        const hy = ((s.hand.cursor.y * window.innerHeight - rect.top) / rect.height) * GRID;
        if (hx >= 0 && hx <= GRID && hy >= 0 && hy <= GRID) {
          const dx = hx - snake[0].x;
          const dy = hy - snake[0].y;
          if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 1) {
            if (dx > 0 && dirRef.current.x !== -1) dirRef.current = { x: 1, y: 0 };
            else if (dx < 0 && dirRef.current.x !== 1) dirRef.current = { x: -1, y: 0 };
          } else if (Math.abs(dy) > 1) {
            if (dy > 0 && dirRef.current.y !== -1) dirRef.current = { x: 0, y: 1 };
            else if (dy < 0 && dirRef.current.y !== 1) dirRef.current = { x: 0, y: -1 };
          }
        }
      }

      const head = {
        x: (snake[0].x + dirRef.current.x + GRID) % GRID,
        y: (snake[0].y + dirRef.current.y + GRID) % GRID,
      };

      if (snake.some((seg) => seg.x === head.x && seg.y === head.y)) {
        dead = true;
        setGameOver(true);
        return;
      }

      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        curScore += 10;
        setScore(curScore);
        setBest((prev) => {
          const next = Math.max(prev, curScore);
          storage.set('snake_best', next);
          return next;
        });
        placeFood();
      } else {
        snake.pop();
      }

      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) {
        const size = 224;
        const cell = size / GRID;
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, size, size);

        // Food
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(food.x * cell + 3, food.y * cell + 3, cell - 6, cell - 6);

        // Snake
        snake.forEach((seg, idx) => {
          ctx.fillStyle = idx === 0 ? '#ffffff' : 'rgba(255,255,255,0.6)';
          ctx.fillRect(seg.x * cell + 1, seg.y * cell + 1, cell - 2, cell - 2);
        });
      }
    }, 150);

    return () => window.clearInterval(timer);
  }, [focused, resetFlagRef.current]);

  const setDir = (x: number, y: number) => {
    if (dirRef.current.x === -x && dirRef.current.y === -y) return;
    dirRef.current = { x, y };
  };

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
        width={224}
        height={224}
        onPointerDown={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const cx = e.clientX - rect.left - rect.width / 2;
          const cy = e.clientY - rect.top - rect.height / 2;
          if (Math.abs(cx) > Math.abs(cy)) setDir(cx > 0 ? 1 : -1, 0);
          else setDir(0, cy > 0 ? 1 : -1);
        }}
        style={{
          width: 210,
          height: 210,
          borderRadius: 10,
          border: '1px solid rgba(255,255,255,0.25)',
        }}
      />
      {!focused && (
        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>{strings.games.paused}</div>
      )}
      {gameOver && (
        <button
          data-spatial-clickable="true"
          onClick={() => {
            resetFlagRef.current++;
            setGameOver(false);
          }}
          style={{ minHeight: 32, padding: '0 12px', borderRadius: 8, fontSize: 11 }}
        >
          {strings.games.restart}
        </button>
      )}
    </div>
  );
};
