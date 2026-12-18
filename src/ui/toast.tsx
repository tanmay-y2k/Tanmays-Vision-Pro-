import React from 'react';
import { useStore } from '../core/store';

export const ToastBanner: React.FC = () => {
  const msg = useStore((s) => s.toastMessage);
  if (!msg) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 14,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9500,
        padding: '8px 18px',
        borderRadius: 999,
        backgroundColor: 'rgba(0, 0, 0, 0.92)',
        border: '1px solid rgba(255, 255, 255, 0.35)',
        color: '#ffffff',
        fontSize: 12,
        letterSpacing: '0.02em',
        pointerEvents: 'none',
        whiteSpace: 'nowrap',
      }}
    >
      {msg}
    </div>
  );
};
