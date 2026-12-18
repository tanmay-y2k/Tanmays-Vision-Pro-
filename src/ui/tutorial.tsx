import React, { useEffect, useState } from 'react';
import { cameraManager } from '../camera/camera';
import { getStrings } from '../core/i18n';
import { store, useStore } from '../core/store';
import { gestureBus } from '../gestures/events';
import { handTracker } from '../gestures/tracker';
import { gyroTracker } from '../sensors/gyro';
import { requestMotionPermissions } from '../sensors/permissions';
import { SpatialButton } from './button';

export const FirstRunFlow: React.FC = () => {
  const step = useStore((s) => s.firstRunStep);
  const lang = useStore((s) => s.settings.language);
  const cameraStatus = useStore((s) => s.cameraStatus);
  const sensorStatus = useStore((s) => s.sensorStatus);
  const strings = getStrings(lang);

  // Calibration state (10 seconds total: 3.5s open + 3.5s pinch + 3s steady)
  const [calibRunning, setCalibRunning] = useState(false);
  const [calibSecLeft, setCalibSecLeft] = useState(10);
  const [calibPhase, setCalibPhase] = useState<'open' | 'pinch' | 'steady'>('open');

  // Tutorial checklist state
  const [practiced, setPracticed] = useState({
    pinch: false,
    drag: false,
    palm: false,
    fist: false,
  });

  useEffect(() => {
    if (step !== 'calibration' || !calibRunning) return;
    const session = handTracker.startCalibrationSession('open');
    setCalibSecLeft(10);
    setCalibPhase('open');
    const started = Date.now();

    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - started) / 1000;
      const left = Math.max(0, Math.ceil(10 - elapsed));
      setCalibSecLeft(left);

      if (elapsed < 3.5) {
        setCalibPhase('open');
        handTracker.setCalibrationPhase('open');
      } else if (elapsed < 7.0) {
        setCalibPhase('pinch');
        handTracker.setCalibrationPhase('pinch');
      } else if (elapsed < 10.0) {
        setCalibPhase('steady');
        handTracker.setCalibrationPhase('steady');
      } else {
        window.clearInterval(timer);
        session.finalize();
        handTracker.stopCalibrationSession();
        setCalibRunning(false);
        store.showToast(strings.calibComplete);
        store.setFirstRunStep('tutorial');
      }
    }, 200);

    return () => {
      window.clearInterval(timer);
      handTracker.stopCalibrationSession();
    };
  }, [step, calibRunning, strings.calibComplete]);

  useEffect(() => {
    if (step !== 'tutorial') return;
    const unsubs = [
      gestureBus.on('tap', () => setPracticed((p) => ({ ...p, pinch: true }))),
      gestureBus.on('dragStart', () => setPracticed((p) => ({ ...p, drag: true }))),
      gestureBus.on('toggleLauncher', () => setPracticed((p) => ({ ...p, palm: true }))),
      gestureBus.on('closeWindow', () => setPracticed((p) => ({ ...p, fist: true }))),
    ];
    return () => unsubs.forEach((u) => u());
  }, [step]);

  if (step === 'complete') return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 8500,
        backgroundColor: 'rgba(0, 0, 0, 0.94)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        style={{
          width: 'min(94vw, 420px)',
          padding: 24,
          borderRadius: 18,
          border: '1px solid rgba(255,255,255,0.28)',
          backgroundColor: '#000000',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        {/* Language Toggle Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 12, letterSpacing: '0.12em', color: 'rgba(255,255,255,0.6)' }}>
            AETHER OS
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <SpatialButton
              compact
              active={lang === 'en'}
              onClick={() => store.updateSettings({ language: 'en' })}
            >
              EN
            </SpatialButton>
            <SpatialButton
              compact
              active={lang === 'hi'}
              onClick={() => store.updateSettings({ language: 'hi' })}
            >
              हिं
            </SpatialButton>
          </div>
        </div>

        {step === 'welcome' && (
          <>
            <h1 style={{ margin: 0, fontSize: 26, fontWeight: 500, letterSpacing: '-0.02em' }}>
              {strings.appName}
            </h1>
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.75)', fontSize: 14 }}>
              {strings.tagline}
            </p>
            <div
              style={{
                padding: 12,
                borderRadius: 12,
                border: '1px solid rgba(255,255,255,0.22)',
                fontSize: 13,
                color: 'rgba(255,255,255,0.88)',
              }}
            >
              {strings.privacyNotice}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
              <SpatialButton active onClick={() => store.setFirstRunStep('camera')}>
                {strings.getStarted}
              </SpatialButton>
              <SpatialButton onClick={() => store.setFirstRunStep('complete')}>
                {strings.skipSetup}
              </SpatialButton>
            </div>
          </>
        )}

        {step === 'camera' && (
          <>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 500 }}>{strings.camPermTitle}</h2>
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.75)', fontSize: 13 }}>
              {strings.camPermDesc}
            </p>
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.6)', fontSize: 12 }}>
              {strings.privacyNotice}
            </p>

            {cameraStatus === 'denied' && (
              <div style={errBoxStyle}>{strings.camPermDenied}</div>
            )}
            {cameraStatus === 'missing' && (
              <div style={errBoxStyle}>{strings.camNotFound}</div>
            )}
            {cameraStatus === 'granted' && (
              <div style={okBoxStyle}>{strings.camPermGranted}</div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <SpatialButton
                active
                onClick={async () => {
                  const res = await cameraManager.start();
                  if (res === 'granted') {
                    handTracker.start();
                    store.setFirstRunStep('motion');
                  }
                }}
              >
                {cameraStatus === 'denied' ? strings.retry : strings.camPermGrant}
              </SpatialButton>
              <SpatialButton onClick={() => store.setFirstRunStep('motion')}>
                {strings.continueTouchOnly}
              </SpatialButton>
            </div>
          </>
        )}

        {step === 'motion' && (
          <>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 500 }}>{strings.motionPermTitle}</h2>
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.75)', fontSize: 13 }}>
              {strings.motionPermDesc}
            </p>

            {(sensorStatus === 'missing' || sensorStatus === 'denied') && (
              <div style={errBoxStyle}>{strings.motionMissing}</div>
            )}
            {sensorStatus === 'granted' && (
              <div style={okBoxStyle}>{strings.motionPermGranted}</div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <SpatialButton
                active
                onClick={async () => {
                  const res = await requestMotionPermissions();
                  gyroTracker.start();
                  if (res === 'granted') {
                    store.setFirstRunStep(cameraStatus === 'granted' ? 'calibration' : 'tutorial');
                  }
                }}
              >
                {strings.motionPermGrant}
              </SpatialButton>
              <SpatialButton
                onClick={() => {
                  gyroTracker.start();
                  store.setFirstRunStep(cameraStatus === 'granted' ? 'calibration' : 'tutorial');
                }}
              >
                {strings.useDragFallback}
              </SpatialButton>
            </div>
          </>
        )}

        {step === 'calibration' && (
          <>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 500 }}>{strings.calibTitle}</h2>
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.75)', fontSize: 13 }}>
              {strings.calibDesc}
            </p>

            {calibRunning ? (
              <div
                style={{
                  padding: 16,
                  borderRadius: 12,
                  border: '1px solid rgba(255,255,255,0.35)',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 600 }}>{calibSecLeft}s</div>
                <div style={{ marginTop: 6, fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>
                  {calibPhase === 'open'
                    ? strings.calibOpenPrompt
                    : calibPhase === 'pinch'
                    ? strings.calibPinchPrompt
                    : strings.calibHoldSteady}
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <SpatialButton active onClick={() => setCalibRunning(true)}>
                  {strings.calibStart}
                </SpatialButton>
                <SpatialButton onClick={() => store.setFirstRunStep('tutorial')}>
                  {strings.calibSkip}
                </SpatialButton>
              </div>
            )}
          </>
        )}

        {step === 'tutorial' && (
          <>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 500 }}>{strings.tutTitle}</h2>
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.75)', fontSize: 13 }}>
              {strings.tutDesc}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(
                [
                  ['pinch', strings.tutPinch],
                  ['drag', strings.tutDrag],
                  ['palm', strings.tutPalm],
                  ['fist', strings.tutFist],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  data-spatial-clickable="true"
                  onClick={() => setPracticed((p) => ({ ...p, [key]: true }))}
                  style={{
                    minHeight: 48,
                    padding: '10px 14px',
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    border: practiced[key]
                      ? '1px solid #ffffff'
                      : '1px solid rgba(255,255,255,0.2)',
                    backgroundColor: practiced[key] ? 'rgba(255,255,255,0.14)' : 'transparent',
                    fontSize: 13,
                  }}
                >
                  <span>{label}</span>
                  <span>{practiced[key] ? '✓' : '○'}</span>
                </button>
              ))}
            </div>

            <SpatialButton active onClick={() => store.setFirstRunStep('complete')}>
              {strings.tutFinish}
            </SpatialButton>
          </>
        )}
      </div>
    </div>
  );
};

const errBoxStyle: React.CSSProperties = {
  padding: 10,
  borderRadius: 10,
  border: '1px solid rgba(255,255,255,0.38)',
  backgroundColor: 'rgba(255,255,255,0.06)',
  fontSize: 12,
};

const okBoxStyle: React.CSSProperties = {
  padding: 10,
  borderRadius: 10,
  border: '1px solid rgba(255,255,255,0.55)',
  fontSize: 12,
};
