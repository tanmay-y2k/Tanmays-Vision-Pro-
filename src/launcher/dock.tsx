import React from 'react';
import { getStrings } from '../core/i18n';
import { AppId, store, useStore } from '../core/store';
import { gyroTracker } from '../sensors/gyro';
import { windowManager } from '../spatial/windowManager';
import { APP_REGISTRY } from './appRegistry';

const AppIconSvg: React.FC<{ id: AppId }> = ({ id }) => {
  const common = {
    width: 20,
    height: 20,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: '#ffffff',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (id) {
    case 'browser':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <ellipse cx="12" cy="12" rx="4" ry="9" />
          <line x1="3" y1="12" x2="21" y2="12" />
        </svg>
      );
    case 'paint':
      return (
        <svg {...common}>
          <path d="M12 19l7-7 3 3-7 7-3-3z" />
          <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
        </svg>
      );
    case 'video':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <polygon points="10,9 16,12 10,15" fill="#ffffff" stroke="none" />
        </svg>
      );
    case 'notes':
      return (
        <svg {...common}>
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <line x1="8" y1="8" x2="16" y2="8" />
          <line x1="8" y1="12" x2="16" y2="12" />
          <line x1="8" y1="16" x2="13" y2="16" />
        </svg>
      );
    case 'games':
      return (
        <svg {...common}>
          <rect x="3" y="7" width="18" height="10" rx="4" />
          <line x1="7" y1="12" x2="11" y2="12" />
          <line x1="9" y1="10" x2="9" y2="14" />
          <circle cx="15.5" cy="11" r="1" fill="#ffffff" />
          <circle cx="17.5" cy="13" r="1" fill="#ffffff" />
        </svg>
      );
    case 'camera':
      return (
        <svg {...common}>
          <path d="M4 8h3l2-2h6l2 2h3v11H4z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
      );
    case 'gallery':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="8.5" cy="9" r="1.5" />
          <path d="M4 17l5-5 4 4 3-3 4 4" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <polyline points="12,7 12,12 15.5,14" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1l2.1-2.1M17 7l2.1-2.1" />
        </svg>
      );
  }
};

export const LauncherDock: React.FC = () => {
  const open = useStore((s) => s.launcherOpen);
  const vrMode = useStore((s) => s.vrMode);
  const windows = useStore((s) => s.windows);
  const lang = useStore((s) => s.settings.language);
  const strings = getStrings(lang);

  if (vrMode) return null;

  return (
    <div
      style={{
        position: 'fixed',
        left: '50%',
        bottom: 12,
        transform: 'translateX(-50%)',
        zIndex: 4000,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 8,
        maxWidth: '96vw',
      }}
    >
      {open && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 10px',
            borderRadius: 999,
            backgroundColor: 'rgba(0, 0, 0, 0.92)',
            border: '1px solid rgba(255, 255, 255, 0.28)',
            overflowX: 'auto',
            maxWidth: '94vw',
          }}
        >
          {APP_REGISTRY.map((app) => {
            const win = windows.find((w) => w.appId === app.id);
            const isOpen = !!win;
            const isMinimized = !!win?.minimized;
            return (
              <button
                key={app.id}
                data-spatial-clickable="true"
                title={strings.apps[app.id]}
                aria-label={strings.apps[app.id]}
                onClick={() => windowManager.openApp(app.id)}
                style={{
                  position: 'relative',
                  minWidth: 44,
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  border: win?.focused
                    ? '1px solid rgba(255,255,255,0.85)'
                    : '1px solid rgba(255,255,255,0.22)',
                  backgroundColor: win?.focused
                    ? 'rgba(255,255,255,0.16)'
                    : 'rgba(255,255,255,0.04)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <AppIconSvg id={app.id} />
                {isOpen && (
                  <span
                    style={{
                      position: 'absolute',
                      bottom: 2,
                      width: isMinimized ? 4 : 6,
                      height: 3,
                      borderRadius: 2,
                      backgroundColor: isMinimized ? 'rgba(255,255,255,0.45)' : '#ffffff',
                    }}
                  />
                )}
              </button>
            );
          })}

          <div
            style={{
              width: 1,
              height: 24,
              backgroundColor: 'rgba(255,255,255,0.2)',
              margin: '0 2px',
              flexShrink: 0,
            }}
          />

          <button
            data-spatial-clickable="true"
            title={strings.vrMode}
            aria-label={strings.vrMode}
            onClick={() => store.setState({ vrMode: true })}
            style={{
              minWidth: 44,
              height: 44,
              padding: '0 10px',
              borderRadius: 999,
              border: '1px solid rgba(255,255,255,0.35)',
              backgroundColor: 'rgba(255,255,255,0.08)',
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.06em',
              flexShrink: 0,
            }}
          >
            VR
          </button>

          <button
            data-spatial-clickable="true"
            title={strings.recenter}
            aria-label={strings.recenter}
            onClick={() => {
              gyroTracker.recenter();
              store.showToast(strings.recenter);
            }}
            style={{
              minWidth: 44,
              width: 44,
              height: 44,
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.22)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8">
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
            </svg>
          </button>
        </div>
      )}

      <button
        data-spatial-clickable="true"
        aria-label={strings.dockToggle}
        onClick={() => store.setState({ launcherOpen: !open })}
        style={{
          minWidth: 84,
          height: 18,
          borderRadius: 999,
          border: '1px solid rgba(255,255,255,0.26)',
          backgroundColor: 'rgba(0,0,0,0.85)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span
          style={{
            width: 34,
            height: 2,
            borderRadius: 2,
            backgroundColor: 'rgba(255,255,255,0.6)',
          }}
        />
      </button>
    </div>
  );
};
