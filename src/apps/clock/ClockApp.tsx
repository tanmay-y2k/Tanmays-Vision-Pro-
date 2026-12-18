import React, { useEffect, useState } from 'react';
import { getStrings } from '../../core/i18n';
import { useStore } from '../../core/store';
import { AppComponentProps } from '../../launcher/appRegistry';

interface BatteryManagerLike {
  level: number;
  charging: boolean;
  addEventListener: (ev: string, cb: () => void) => void;
  removeEventListener: (ev: string, cb: () => void) => void;
}

const ClockApp: React.FC<AppComponentProps> = () => {
  const lang = useStore((s) => s.settings.language);
  const strings = getStrings(lang);
  const [now, setNow] = useState(() => new Date());
  const [battery, setBattery] = useState<{ level: number; charging: boolean } | null>(null);

  const [swRunning, setSwRunning] = useState(false);
  const [swMs, setSwMs] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryManagerLike> };
    if (!nav.getBattery) return;
    let mgr: BatteryManagerLike | null = null;
    const sync = () => {
      if (mgr) setBattery({ level: Math.round(mgr.level * 100), charging: mgr.charging });
    };
    nav
      .getBattery()
      .then((b) => {
        mgr = b;
        sync();
        b.addEventListener('levelchange', sync);
        b.addEventListener('chargingchange', sync);
      })
      .catch(() => {});
    return () => {
      if (mgr) {
        mgr.removeEventListener('levelchange', sync);
        mgr.removeEventListener('chargingchange', sync);
      }
    };
  }, []);

  useEffect(() => {
    if (!swRunning) return;
    const start = Date.now() - swMs;
    const id = window.setInterval(() => setSwMs(Date.now() - start), 100);
    return () => window.clearInterval(id);
  }, [swRunning]);

  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateStr = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        padding: 14,
        justifyContent: 'space-between',
      }}
    >
      <div>
        <div style={{ fontSize: 32, fontWeight: 300, letterSpacing: '0.02em' }}>{timeStr}</div>
        <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 2 }}>{dateStr}</div>
      </div>

      {/* Battery Widget */}
      <div
        style={{
          padding: 10,
          borderRadius: 10,
          border: '1px solid rgba(255,255,255,0.2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 12,
        }}
      >
        <span>{strings.clock.battery}</span>
        {battery ? (
          <span>
            {battery.level}% · {battery.charging ? strings.clock.charging : strings.clock.discharging}
          </span>
        ) : (
          <span style={{ color: 'rgba(255,255,255,0.5)' }}>{strings.clock.batteryUnsupported}</span>
        )}
      </div>

      {/* Minimalist Stopwatch */}
      <div
        style={{
          padding: 10,
          borderRadius: 10,
          border: '1px solid rgba(255,255,255,0.2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
        }}
      >
        <span style={{ fontFamily: 'monospace', fontSize: 14 }}>
          {(swMs / 1000).toFixed(1)}s
        </span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            data-spatial-clickable="true"
            onClick={() => setSwRunning((r) => !r)}
            style={{ minHeight: 30, padding: '0 10px', borderRadius: 8, fontSize: 11 }}
          >
            {swRunning ? strings.clock.pause : strings.clock.start}
          </button>
          <button
            data-spatial-clickable="true"
            onClick={() => {
              setSwRunning(false);
              setSwMs(0);
            }}
            style={{ minHeight: 30, padding: '0 10px', borderRadius: 8, fontSize: 11 }}
          >
            {strings.clock.reset}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ClockApp;
