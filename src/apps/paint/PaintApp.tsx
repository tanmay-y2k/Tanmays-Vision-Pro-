import React, { useEffect, useRef, useState } from 'react';
import { getStrings } from '../../core/i18n';
import { storage } from '../../core/storage';
import { store, useStore } from '../../core/store';
import { AppComponentProps } from '../../launcher/appRegistry';

const COLORS = ['#ffffff', '#8fe3ff', '#ff5f5f', '#ffd166', '#6ef3a5', '#c49bff'];

const PaintApp: React.FC<AppComponentProps> = ({ focused }) => {
  const lang = useStore((s) => s.settings.language);
  const strings = getStrings(lang);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [color, setColor] = useState(COLORS[0]);
  const [brushSize, setBrushSize] = useState(4);
  const [eraser, setEraser] = useState(false);

  const undoStack = useRef<ImageData[]>([]);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const airDrawingRef = useRef(false);

  const pushUndo = () => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    undoStack.current.push(ctx.getImageData(0, 0, c.width, c.height));
    if (undoStack.current.length > 20) undoStack.current.shift();
  };

  const drawSegment = (x0: number, y0: number, x1: number, y1: number) => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    ctx.strokeStyle = eraser ? '#000000' : color;
    ctx.lineWidth = eraser ? brushSize * 3 : brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };

  useEffect(() => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (c && ctx) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, c.width, c.height);
    }
  }, []);

  // Air-drawing with hand pinch when Paint window is focused
  useEffect(() => {
    if (!focused) return;
    return store.subscribeFrame((s) => {
      const c = canvasRef.current;
      if (!c) return;
      const isPinch = s.hand.present && (s.hand.gesture === 'pinch' || s.hand.gesture === 'drag');
      if (!isPinch) {
        airDrawingRef.current = false;
        return;
      }
      const rect = c.getBoundingClientRect();
      const px = s.hand.cursor.x * window.innerWidth;
      const py = s.hand.cursor.y * window.innerHeight;
      if (px < rect.left || px > rect.right || py < rect.top || py > rect.bottom) {
        airDrawingRef.current = false;
        return;
      }
      const cx = ((px - rect.left) / rect.width) * c.width;
      const cy = ((py - rect.top) / rect.height) * c.height;

      if (!airDrawingRef.current) {
        pushUndo();
        airDrawingRef.current = true;
        lastPtRef.current = { x: cx, y: cy };
      } else if (lastPtRef.current) {
        drawSegment(lastPtRef.current.x, lastPtRef.current.y, cx, cy);
        lastPtRef.current = { x: cx, y: cy };
      }
    });
  }, [focused, color, brushSize, eraser]);

  const toCanvasCoords = (clientX: number, clientY: number) => {
    const c = canvasRef.current!;
    const rect = c.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * c.width,
      y: ((clientY - rect.top) / rect.height) * c.height,
    };
  };

  const handleUndo = () => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    const prev = undoStack.current.pop();
    if (ctx && prev) {
      ctx.putImageData(prev, 0, 0);
    }
  };

  const handleClear = () => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    pushUndo();
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, c.width, c.height);
  };

  const handleSave = () => {
    const c = canvasRef.current;
    if (!c) return;
    const dataUrl = c.toDataURL('image/png');
    const gallery = storage.get<{ id: string; src: string; createdAt: number; label: string }[]>(
      'gallery_items',
      []
    );
    gallery.unshift({
      id: `paint_${Date.now()}`,
      src: dataUrl,
      createdAt: Date.now(),
      label: 'Paint',
    });
    storage.set('gallery_items', gallery.slice(0, 24));
    const link = document.createElement('a');
    link.download = `aether-paint-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
    store.showToast(strings.paint.savedToast);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: 8, gap: 6 }}>
      {/* Palette + Tools */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        {COLORS.map((c) => (
          <button
            key={c}
            data-spatial-clickable="true"
            onClick={() => {
              setColor(c);
              setEraser(false);
            }}
            style={{
              width: 24,
              height: 24,
              borderRadius: '50%',
              backgroundColor: c,
              border: !eraser && color === c ? '2px solid #ffffff' : '1px solid rgba(255,255,255,0.25)',
            }}
          />
        ))}
        <button
          data-spatial-clickable="true"
          onClick={() => setEraser((e) => !e)}
          style={{
            minHeight: 28,
            padding: '0 8px',
            borderRadius: 6,
            fontSize: 11,
            border: eraser ? '1px solid #ffffff' : '1px solid rgba(255,255,255,0.22)',
            backgroundColor: eraser ? 'rgba(255,255,255,0.18)' : 'transparent',
          }}
        >
          {strings.paint.eraser}
        </button>
        <input
          type="range"
          min={2}
          max={16}
          value={brushSize}
          onChange={(e) => setBrushSize(Number(e.target.value))}
          style={{ width: 62 }}
          className="aether-mono-slider"
        />
      </div>

      <canvas
        ref={canvasRef}
        width={480}
        height={360}
        onPointerDown={(e) => {
          e.stopPropagation();
          pushUndo();
          drawingRef.current = true;
          lastPtRef.current = toCanvasCoords(e.clientX, e.clientY);
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drawingRef.current || !lastPtRef.current) return;
          const pt = toCanvasCoords(e.clientX, e.clientY);
          drawSegment(lastPtRef.current.x, lastPtRef.current.y, pt.x, pt.y);
          lastPtRef.current = pt;
        }}
        onPointerUp={() => {
          drawingRef.current = false;
          lastPtRef.current = null;
        }}
        style={{
          flex: 1,
          minHeight: 0,
          width: '100%',
          borderRadius: 10,
          border: '1px solid rgba(255,255,255,0.22)',
          backgroundColor: '#000000',
          touchAction: 'none',
        }}
      />

      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
        <button data-spatial-clickable="true" onClick={handleUndo} style={toolBtn}>
          {strings.paint.undo}
        </button>
        <button data-spatial-clickable="true" onClick={handleClear} style={toolBtn}>
          {strings.paint.clear}
        </button>
        <button
          data-spatial-clickable="true"
          onClick={handleSave}
          style={{ ...toolBtn, border: '1px solid rgba(255,255,255,0.55)' }}
        >
          {strings.paint.save}
        </button>
      </div>
    </div>
  );
};

const toolBtn: React.CSSProperties = {
  minHeight: 32,
  padding: '0 10px',
  borderRadius: 8,
  fontSize: 11,
};

export default PaintApp;
