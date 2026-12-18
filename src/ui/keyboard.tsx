import React, { useState } from 'react';
import { getStrings } from '../core/i18n';
import { store, useStore } from '../core/store';

const ALPHA_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['⇧', 'z', 'x', 'c', 'v', 'b', 'n', 'm', '⌫'],
];

const NUM_ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['-', '/', ':', ';', '(', ')', '$', '&', '@', '"'],
  ['.', ',', '?', '!', "'", '_', '#', '%', '⌫'],
];

export const PinchKeyboard: React.FC = () => {
  const target = useStore((s) => s.keyboardTarget);
  const lang = useStore((s) => s.settings.language);
  const strings = getStrings(lang);
  const [shift, setShift] = useState(false);
  const [numMode, setNumMode] = useState(false);

  if (!target) return null;

  const pressKey = (key: string) => {
    if (key === '⇧') {
      setShift((s) => !s);
      return;
    }
    if (key === '⌫') {
      const next = target.value.slice(0, -1);
      target.onChange(next);
      store.setState({ keyboardTarget: { ...target, value: next } });
      return;
    }
    if (key === 'SPACE') {
      const next = target.value + ' ';
      target.onChange(next);
      store.setState({ keyboardTarget: { ...target, value: next } });
      return;
    }
    if (key === 'ENTER') {
      if (target.onSubmit) {
        target.onSubmit();
      } else {
        const next = target.value + '\n';
        target.onChange(next);
        store.setState({ keyboardTarget: { ...target, value: next } });
      }
      return;
    }
    const ch = shift && !numMode ? key.toUpperCase() : key;
    const next = target.value + ch;
    target.onChange(next);
    store.setState({ keyboardTarget: { ...target, value: next } });
    if (shift) setShift(false);
  };

  const rows = numMode ? NUM_ROWS : ALPHA_ROWS;

  return (
    <div
      style={{
        position: 'fixed',
        left: '50%',
        bottom: 78,
        transform: 'translateX(-50%)',
        width: 'min(96vw, 440px)',
        padding: 10,
        borderRadius: 14,
        backgroundColor: 'rgba(0,0,0,0.96)',
        border: '1px solid rgba(255,255,255,0.42)',
        zIndex: 9000,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          padding: '2px 4px',
          borderBottom: '1px solid rgba(255,255,255,0.14)',
          fontSize: 12,
        }}
      >
        <span
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            color: 'rgba(255,255,255,0.78)',
            flex: 1,
          }}
        >
          {target.value || '…'}
        </span>
        <button
          data-spatial-clickable="true"
          onClick={() => store.setState({ keyboardTarget: null })}
          style={{
            minHeight: 36,
            padding: '0 10px',
            borderRadius: 8,
            fontSize: 12,
          }}
        >
          {strings.done}
        </button>
      </div>

      {rows.map((row, idx) => (
        <div
          key={idx}
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 4,
          }}
        >
          {row.map((k) => {
            const label = shift && !numMode && k.length === 1 ? k.toUpperCase() : k;
            return (
              <button
                key={k}
                data-spatial-clickable="true"
                onClick={() => pressKey(k)}
                style={{
                  flex: k === '⇧' || k === '⌫' ? 1.4 : 1,
                  minHeight: 40,
                  borderRadius: 8,
                  border: '1px solid rgba(255,255,255,0.2)',
                  backgroundColor:
                    k === '⇧' && shift ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.04)',
                  fontSize: 14,
                  fontWeight: 500,
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      ))}

      <div style={{ display: 'flex', gap: 6 }}>
        <button
          data-spatial-clickable="true"
          onClick={() => setNumMode((m) => !m)}
          style={{ width: 64, minHeight: 40, borderRadius: 8, fontSize: 12 }}
        >
          {numMode ? 'ABC' : '123'}
        </button>
        <button
          data-spatial-clickable="true"
          onClick={() => pressKey('SPACE')}
          style={{ flex: 1, minHeight: 40, borderRadius: 8, fontSize: 12 }}
        >
          SPACE
        </button>
        <button
          data-spatial-clickable="true"
          onClick={() => pressKey('ENTER')}
          style={{ width: 76, minHeight: 40, borderRadius: 8, fontSize: 12 }}
        >
          ⏎
        </button>
      </div>
    </div>
  );
};
