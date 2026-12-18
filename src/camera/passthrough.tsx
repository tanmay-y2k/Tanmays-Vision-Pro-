import React, { useEffect, useRef } from 'react';
import { useStore } from '../core/store';
import { cameraManager } from './camera';

export const PassthroughBackground: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const dim = useStore((s) => s.settings.passthroughDim);
  const vrMode = useStore((s) => s.vrMode);
  const cameraFacing = useStore((s) => s.settings.cameraFacing);

  useEffect(() => {
    cameraManager.setVideoElement(videoRef.current);
    return () => {
      cameraManager.setVideoElement(null);
    };
  }, []);

  const opacity = Math.max(0.05, Math.min(1, 1 - dim));

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: '#000000',
        zIndex: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: cameraFacing === 'user' ? 'scaleX(-1)' : 'none',
          opacity: vrMode ? 0 : opacity,
          transition: 'opacity 180ms ease-out',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 50% 50%, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.82) 100%)',
        }}
      />
    </div>
  );
};
