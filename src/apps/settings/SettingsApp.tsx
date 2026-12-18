import React, { useEffect, useState } from 'react';
import { QualityTier } from '../../core/device';
import { getStrings } from '../../core/i18n';
import { store, useStore } from '../../core/store';
import { AppComponentProps } from '../../launcher/appRegistry';
import { gyroTracker } from '../../sensors/gyro';

const SettingsApp: React.FC<AppComponentProps> = () => {
  const settings = useStore((s) => s.settings);
  const strings = getStrings(settings.language);
  const [pose, setPose] = useState({ yaw: 0, pitch: 0, roll: 0 });

  useEffect(() => {
    const id = window.setInterval(() => {
      const p = store.getState().headPose;
      setPose({ yaw: p.yaw, pitch: p.pitch, roll: p.roll });
    }, 100);
    return () => window.clearInterval(id);
  }, []);

  const renderAxisBar = (label: string, val: number) => {
    const pct = Math.max(0, Math.min(100, 50 + (val / 45) * 50));
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11 }}>
        <span style={{ width: 34 }}>{label}</span>
        <div
          style={{
            flex: 1,
            height: 4,
            backgroundColor: 'rgba(255,255,255,0.16)',
            position: 'relative',
            borderRadius: 2,
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: `${pct}%`,
              top: -3,
              width: 6,
              height: 10,
              marginLeft: -3,
              backgroundColor: '#ffffff',
              borderRadius: 2,
            }}
          />
        </div>
        <span style={{ width: 42, textAlign: 'right', fontFamily: 'monospace' }}>
          {val.toFixed(0)}°
        </span>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', padding: 12, gap: 14, fontSize: 12 }}>
      {/* Language */}
      <div style={sectionStyle}>
        <div style={labelRow}>{strings.settings.language}</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {(['en', 'hi'] as const).map((lng) => (
            <button
              key={lng}
              data-spatial-clickable="true"
              onClick={() => store.updateSettings({ language: lng })}
              style={{
                flex: 1,
                minHeight: 34,
                borderRadius: 8,
                border:
                  settings.language === lng
                    ? '1px solid #fff'
                    : '1px solid rgba(255,255,255,0.2)',
                backgroundColor:
                  settings.language === lng ? 'rgba(255,255,255,0.14)' : 'transparent',
              }}
            >
              {lng === 'en' ? 'English' : 'हिंदी (Hindi)'}
            </button>
          ))}
        </div>
      </div>

      {/* Camera Facing (Back / Front) */}
      <div style={sectionStyle}>
        <div style={labelRow}>{strings.settings.cameraFacing}</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {(
            [
              ['environment', strings.settings.cameraBack],
              ['user', strings.settings.cameraFront],
            ] as const
          ).map(([facing, label]) => (
            <button
              key={facing}
              data-spatial-clickable="true"
              onClick={() => {
                if (settings.cameraFacing === facing) return;
                store.updateSettings({ cameraFacing: facing });
                import('../../camera/camera').then(({ cameraManager }) => {
                  void cameraManager.start();
                });
              }}
              style={{
                flex: 1,
                minHeight: 34,
                borderRadius: 8,
                border:
                  settings.cameraFacing === facing
                    ? '1px solid #fff'
                    : '1px solid rgba(255,255,255,0.2)',
                backgroundColor:
                  settings.cameraFacing === facing ? 'rgba(255,255,255,0.14)' : 'transparent',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Live 3-Axis Gyro Indicator + Recenter */}
      <div style={sectionStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{strings.settings.gyroLive}</span>
          <button
            data-spatial-clickable="true"
            onClick={() => {
              gyroTracker.recenter();
              store.showToast(strings.recenter);
            }}
            style={{ minHeight: 28, padding: '0 10px', borderRadius: 999, fontSize: 11 }}
          >
            {strings.recenter}
          </button>
        </div>
        {renderAxisBar('YAW', pose.yaw)}
        {renderAxisBar('PITCH', pose.pitch)}
        {renderAxisBar('ROLL', pose.roll)}

        <label style={sliderLabel}>
          <span>
            {strings.settings.gyroSensitivity}: {settings.gyroSensitivity.toFixed(1)}x
          </span>
          <input
            type="range"
            min={0.2}
            max={2.4}
            step={0.1}
            value={settings.gyroSensitivity}
            onChange={(e) => store.updateSettings({ gyroSensitivity: Number(e.target.value) })}
            className="aether-mono-slider"
          />
        </label>
      </div>

      {/* Quality Tier & Performance */}
      <div style={sectionStyle}>
        <div style={labelRow}>{strings.settings.qualityTier}</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {(
            [
              ['high', strings.settings.tierHigh],
              ['balanced', strings.settings.tierBalanced],
              ['low-power', strings.settings.tierLow],
            ] as [QualityTier, string][]
          ).map(([tier, lbl]) => (
            <button
              key={tier}
              data-spatial-clickable="true"
              onClick={() =>
                store.updateSettings({ qualityTier: tier, lowPower: tier === 'low-power' })
              }
              style={{
                flex: 1,
                minHeight: 32,
                borderRadius: 8,
                fontSize: 11,
                border:
                  settings.qualityTier === tier
                    ? '1px solid #fff'
                    : '1px solid rgba(255,255,255,0.2)',
                backgroundColor:
                  settings.qualityTier === tier ? 'rgba(255,255,255,0.14)' : 'transparent',
              }}
            >
              {lbl}
            </button>
          ))}
        </div>

        <label style={toggleRow}>
          <span>{strings.settings.lowPowerMode}</span>
          <input
            type="checkbox"
            checked={settings.lowPower}
            onChange={(e) => store.updateSettings({ lowPower: e.target.checked })}
          />
        </label>

        <label style={sliderLabel}>
          <span>
            {strings.settings.passthroughDim}: {Math.round(settings.passthroughDim * 100)}%
          </span>
          <input
            type="range"
            min={0}
            max={0.95}
            step={0.05}
            value={settings.passthroughDim}
            onChange={(e) => store.updateSettings({ passthroughDim: Number(e.target.value) })}
            className="aether-mono-slider"
          />
        </label>

        <label style={sliderLabel}>
          <span>
            {strings.settings.gestureSensitivity}: {settings.gestureSensitivity.toFixed(1)}
          </span>
          <input
            type="range"
            min={0.6}
            max={1.6}
            step={0.05}
            value={settings.gestureSensitivity}
            onChange={(e) => store.updateSettings({ gestureSensitivity: Number(e.target.value) })}
            className="aether-mono-slider"
          />
        </label>
      </div>

      {/* VR Stereo Optics */}
      <div style={sectionStyle}>
        <div style={labelRow}>{strings.settings.vrSection}</div>
        <label style={sliderLabel}>
          <span>
            {strings.settings.ipd}: {settings.ipd} mm
          </span>
          <input
            type="range"
            min={54}
            max={74}
            value={settings.ipd}
            onChange={(e) => store.updateSettings({ ipd: Number(e.target.value) })}
            className="aether-mono-slider"
          />
        </label>
        <label style={sliderLabel}>
          <span>
            {strings.settings.leftEyeY}: {settings.vrVerticalOffsetLeft} px
          </span>
          <input
            type="range"
            min={-30}
            max={30}
            value={settings.vrVerticalOffsetLeft}
            onChange={(e) =>
              store.updateSettings({ vrVerticalOffsetLeft: Number(e.target.value) })
            }
            className="aether-mono-slider"
          />
        </label>
        <label style={sliderLabel}>
          <span>
            {strings.settings.rightEyeY}: {settings.vrVerticalOffsetRight} px
          </span>
          <input
            type="range"
            min={-30}
            max={30}
            value={settings.vrVerticalOffsetRight}
            onChange={(e) =>
              store.updateSettings({ vrVerticalOffsetRight: Number(e.target.value) })
            }
            className="aether-mono-slider"
          />
        </label>
        <label style={sliderLabel}>
          <span>
            {strings.settings.fov}: {settings.vrFov}°
          </span>
          <input
            type="range"
            min={70}
            max={110}
            value={settings.vrFov}
            onChange={(e) => store.updateSettings({ vrFov: Number(e.target.value) })}
            className="aether-mono-slider"
          />
        </label>
        <label style={toggleRow}>
          <span>{strings.settings.barrelDistortion}</span>
          <input
            type="checkbox"
            checked={settings.barrelDistortion}
            onChange={(e) => store.updateSettings({ barrelDistortion: e.target.checked })}
          />
        </label>
      </div>

      {/* Calibration, Tutorial & Debug */}
      <div style={sectionStyle}>
        <label style={toggleRow}>
          <span>{strings.settings.debugOverlay}</span>
          <input
            type="checkbox"
            checked={settings.debug}
            onChange={(e) => store.updateSettings({ debug: e.target.checked })}
          />
        </label>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            data-spatial-clickable="true"
            onClick={() => store.setFirstRunStep('calibration')}
            style={{ flex: 1, minHeight: 34, borderRadius: 8, fontSize: 11 }}
          >
            {strings.settings.recalibrate}
          </button>
          <button
            data-spatial-clickable="true"
            onClick={() => store.setFirstRunStep('tutorial')}
            style={{ flex: 1, minHeight: 34, borderRadius: 8, fontSize: 11 }}
          >
            {strings.settings.replayTutorial}
          </button>
        </div>
      </div>
    </div>
  );
};

const sectionStyle: React.CSSProperties = {
  padding: 10,
  borderRadius: 10,
  border: '1px solid rgba(255,255,255,0.18)',
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
};

const labelRow: React.CSSProperties = {
  fontSize: 11,
  color: 'rgba(255,255,255,0.7)',
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
};

const sliderLabel: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
  fontSize: 11,
};

const toggleRow: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  fontSize: 11,
};

export default SettingsApp;
