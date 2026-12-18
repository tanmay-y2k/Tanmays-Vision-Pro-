import React, { useEffect, useRef, useState } from 'react';
import { cameraManager } from '../camera/camera';
import { getStrings } from '../core/i18n';
import { store, useStore } from '../core/store';
import { gestureBus } from '../gestures/events';
import { SpatialWindowView } from '../spatial/window';
import { fovToScale } from './ipd';
import { lockLandscape, unlockOrientation } from './orientationLock';
import { acquireWakeLock, releaseWakeLock } from './wakeLock';

const EyeCursor: React.FC<{ eyeSign: -1 | 1 }> = ({ eyeSign }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const ipd = useStore((s) => s.settings.ipd);

  useEffect(() => {
    const update = () => {
      const el = ref.current;
      if (!el) return;
      const { hand } = store.getState();
      if (!hand.present) {
        el.style.opacity = '0';
        return;
      }
      el.style.opacity = '1';
      const parallax = eyeSign * ((ipd - 54) * 0.35);
      el.style.transform = `translate3d(calc(${hand.cursor.x * 100}% + ${parallax}px), ${
        hand.cursor.y * 100
      }%, 0)`;
    };
    update();
    return store.subscribeFrame(update);
  }, [eyeSign, ipd]);

  return (
    <div
      ref={ref}
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: 14,
        height: 14,
        marginLeft: -7,
        marginTop: -7,
        borderRadius: '50%',
        border: '1.5px solid #8fe3ff',
        backgroundColor: 'rgba(143, 227, 255, 0.25)',
        pointerEvents: 'none',
        zIndex: 99,
      }}
    />
  );
};

export const VrModeOverlay: React.FC = () => {
  const vrMode = useStore((s) => s.vrMode);
  const windows = useStore((s) => s.windows);
  const settings = useStore((s) => s.settings);
  const strings = getStrings(settings.language);
  const [showControls, setShowControls] = useState(false);

  const leftVideoRef = useRef<HTMLVideoElement | null>(null);
  const rightVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!vrMode) return;
    void acquireWakeLock();
    void lockLandscape();

    const unsubExit = gestureBus.on('exitVr', () => {
      store.setState({ vrMode: false });
    });

    const unsubStream = cameraManager.subscribe((stream) => {
      if (leftVideoRef.current) {
        leftVideoRef.current.srcObject = stream;
        leftVideoRef.current.play().catch(() => {});
      }
      if (rightVideoRef.current) {
        rightVideoRef.current.srcObject = stream;
        rightVideoRef.current.play().catch(() => {});
      }
    });

    return () => {
      unsubExit();
      unsubStream();
      void releaseWakeLock();
      unlockOrientation();
    };
  }, [vrMode]);

  if (!vrMode) return null;

  const fovScale = fovToScale(settings.vrFov);
  const passthroughOpacity = Math.max(0.05, 1 - settings.passthroughDim);

  const renderEye = (eye: 'left' | 'right') => {
    const eyeSign: -1 | 1 = eye === 'left' ? -1 : 1;
    const vOffset =
      eye === 'left' ? settings.vrVerticalOffsetLeft : settings.vrVerticalOffsetRight;
    const ipdShift = eyeSign * ((settings.ipd - 64) * 0.8);

    return (
      <div
        style={{
          flex: 1,
          height: '100%',
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: '#000000',
          borderRight: eye === 'left' ? '1px solid rgba(255,255,255,0.22)' : 'none',
          borderRadius: settings.barrelDistortion ? '18% / 14%' : 0,
          transform: settings.barrelDistortion
            ? `translate3d(${ipdShift}px, ${vOffset}px, 0) scale(${fovScale * 0.94})`
            : `translate3d(${ipdShift}px, ${vOffset}px, 0) scale(${fovScale})`,
        }}
      >
        <video
          ref={eye === 'left' ? leftVideoRef : rightVideoRef}
          muted
          playsInline
          autoPlay
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: settings.cameraFacing === 'user' ? 'scaleX(-1)' : 'none',
            opacity: passthroughOpacity,
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: 'scale(0.58)',
            transformOrigin: '50% 50%',
            pointerEvents: 'none',
          }}
        >
          {windows.map((w) => (
            <SpatialWindowView
              key={`${eye}_${w.id}`}
              win={w}
              eyeSign={eyeSign}
              interactive={false}
            />
          ))}
        </div>
        <EyeCursor eyeSign={eyeSign} />
      </div>
    );
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        backgroundColor: '#000000',
        display: 'flex',
        flexDirection: 'row',
      }}
    >
      {renderEye('left')}
      {renderEye('right')}

      {/* Corner Exit & Quick Optics Controls */}
      <div
        style={{
          position: 'absolute',
          top: 10,
          right: 10,
          display: 'flex',
          gap: 8,
          zIndex: 100,
        }}
      >
        <button
          data-spatial-clickable="true"
          onClick={() => setShowControls((v) => !v)}
          style={{
            minHeight: 48,
            padding: '0 12px',
            borderRadius: 999,
            backgroundColor: 'rgba(0,0,0,0.85)',
            border: '1px solid rgba(255,255,255,0.35)',
            fontSize: 12,
          }}
        >
          IPD {settings.ipd}mm
        </button>
        <button
          data-spatial-clickable="true"
          onClick={() => store.setState({ vrMode: false })}
          style={{
            minHeight: 48,
            padding: '0 14px',
            borderRadius: 999,
            backgroundColor: 'rgba(0,0,0,0.85)',
            border: '1px solid rgba(255,255,255,0.5)',
            fontSize: 12,
          }}
        >
          {strings.exitVr}
        </button>
      </div>

      {showControls && (
        <div
          style={{
            position: 'absolute',
            top: 66,
            right: 10,
            width: 240,
            padding: 12,
            borderRadius: 12,
            backgroundColor: 'rgba(0,0,0,0.92)',
            border: '1px solid rgba(255,255,255,0.3)',
            zIndex: 100,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            fontSize: 12,
          }}
        >
          <label>
            {strings.settings.ipd}: {settings.ipd}
            <input
              type="range"
              min={54}
              max={74}
              value={settings.ipd}
              onChange={(e) => store.updateSettings({ ipd: Number(e.target.value) })}
              className="aether-mono-slider"
            />
          </label>
          <label>
            {strings.settings.fov}: {settings.vrFov}°
            <input
              type="range"
              min={70}
              max={110}
              value={settings.vrFov}
              onChange={(e) => store.updateSettings({ vrFov: Number(e.target.value) })}
              className="aether-mono-slider"
            />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>{strings.settings.barrelDistortion}</span>
            <input
              type="checkbox"
              checked={settings.barrelDistortion}
              onChange={(e) => store.updateSettings({ barrelDistortion: e.target.checked })}
            />
          </label>
        </div>
      )}
    </div>
  );
};
