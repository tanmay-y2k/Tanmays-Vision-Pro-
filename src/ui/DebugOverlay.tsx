import React, { useEffect, useState } from 'react';
import { getStrings } from '../core/i18n';
import { store, useStore } from '../core/store';

export const DebugOverlay: React.FC = () => {
  const debug = useStore((s) => s.settings.debug);
  const lang = useStore((s) => s.settings.language);
  const tier = useStore((s) => s.settings.qualityTier);
  const cameraStatus = useStore((s) => s.cameraStatus);
  const sensorStatus = useStore((s) => s.sensorStatus);
  const [snap, setSnap] = useState({
    gesture: 'none',
    confidence: 0,
    fps: 60,
    inferenceMs: 0,
    detectFps: 15,
    idleMode: false,
    handPresent: false,
    yaw: 0,
    pitch: 0,
  });

  useEffect(() => {
    if (!debug) return;
    const id = window.setInterval(() => {
      const s = store.getState();
      setSnap({
        gesture: s.hand.gesture,
        confidence: s.hand.confidence,
        fps: s.trackingStats.fps,
        inferenceMs: s.trackingStats.inferenceMs,
        detectFps: s.trackingStats.effectiveDetectFps,
        idleMode: s.trackingStats.idleMode,
        handPresent: s.hand.present,
        yaw: s.headPose.yaw,
        pitch: s.headPose.pitch,
      });
    }, 120);
    return () => window.clearInterval(id);
  }, [debug]);

  if (!debug) return null;
  const strings = getStrings(lang);

  return (
    <div
      style={{
        position: 'fixed',
        top: 10,
        left: 10,
        zIndex: 9200,
        padding: '8px 10px',
        borderRadius: 10,
        backgroundColor: 'rgba(0,0,0,0.88)',
        border: '1px solid rgba(255,255,255,0.28)',
        fontSize: 11,
        fontFamily: 'monospace',
        lineHeight: 1.45,
        color: '#ffffff',
        pointerEvents: 'none',
      }}
    >
      <div>
        GESTURE: {snap.gesture} ({Math.round(snap.confidence * 100)}%)
      </div>
      <div>
        FPS: {snap.fps} | INF: {snap.inferenceMs}ms @ {snap.detectFps}fps{' '}
        {snap.idleMode ? '[IDLE]' : ''}
      </div>
      <div>
        TIER: {tier} | CAM: {cameraStatus} | GYRO: {sensorStatus}
      </div>
      <div>
        POSE: Y{snap.yaw.toFixed(1)}° P{snap.pitch.toFixed(1)}°
      </div>
      {!snap.handPresent && cameraStatus === 'granted' && (
        <div style={{ color: 'rgba(255,255,255,0.65)', marginTop: 2 }}>{strings.handNotDetected}</div>
      )}
    </div>
  );
};
