import React, { useRef, useState } from 'react';
import { getStrings } from '../../core/i18n';
import { store, useStore } from '../../core/store';
import { AppComponentProps } from '../../launcher/appRegistry';

interface BrowserTab {
  id: string;
  history: string[];
  index: number;
  blocked: boolean;
  loading: boolean;
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'https://en.m.wikipedia.org';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.includes('.') && !trimmed.includes(' ')) return `https://${trimmed}`;
  return `https://en.m.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(trimmed)}`;
}

const DEFAULT_URL = 'https://en.m.wikipedia.org';

const BrowserApp: React.FC<AppComponentProps> = () => {
  const lang = useStore((s) => s.settings.language);
  const strings = getStrings(lang);

  const [tabs, setTabs] = useState<BrowserTab[]>([
    { id: 't1', history: [DEFAULT_URL], index: 0, blocked: false, loading: false },
  ]);
  const [activeTabId, setActiveTabId] = useState('t1');
  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const currentUrl = activeTab.history[activeTab.index] ?? DEFAULT_URL;

  const [inputUrl, setInputUrl] = useState(currentUrl);
  const [reloadNonce, setReloadNonce] = useState(0);
  const timerRef = useRef<number | null>(null);

  const updateTab = (id: string, patch: Partial<BrowserTab>) => {
    setTabs((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const navigate = (raw: string) => {
    const url = normalizeUrl(raw);
    setInputUrl(url);
    const nextHist = activeTab.history.slice(0, activeTab.index + 1).concat(url);
    updateTab(activeTab.id, {
      history: nextHist,
      index: nextHist.length - 1,
      blocked: false,
      loading: true,
    });
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      // Heuristic check if frame never triggers onload or fails silently
    }, 8000);
  };

  const openSystemBrowser = (url: string) => {
    if (window.AetherNative?.openExternal) {
      window.AetherNative.openExternal(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const addTab = () => {
    if (tabs.length >= 3) return;
    const id = `t_${Date.now().toString(36)}`;
    setTabs((prev) => [
      ...prev,
      { id, history: [DEFAULT_URL], index: 0, blocked: false, loading: false },
    ]);
    setActiveTabId(id);
    setInputUrl(DEFAULT_URL);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: 8, gap: 6 }}>
      {/* Tabs Row (max 3 tabs) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {tabs.map((t, i) => (
          <button
            key={t.id}
            data-spatial-clickable="true"
            onClick={() => {
              setActiveTabId(t.id);
              setInputUrl(t.history[t.index]);
            }}
            style={{
              flex: 1,
              minHeight: 32,
              padding: '0 8px',
              borderRadius: 8,
              border:
                t.id === activeTab.id
                  ? '1px solid rgba(255,255,255,0.65)'
                  : '1px solid rgba(255,255,255,0.18)',
              backgroundColor: t.id === activeTab.id ? 'rgba(255,255,255,0.12)' : 'transparent',
              fontSize: 11,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              overflow: 'hidden',
            }}
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {i + 1}. {t.history[t.index].replace(/^https?:\/\//, '').split('/')[0]}
            </span>
            {tabs.length > 1 && (
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  const rem = tabs.filter((x) => x.id !== t.id);
                  setTabs(rem);
                  if (activeTabId === t.id) {
                    setActiveTabId(rem[0].id);
                    setInputUrl(rem[0].history[rem[0].index]);
                  }
                }}
                style={{ paddingLeft: 6, opacity: 0.7 }}
              >
                ×
              </span>
            )}
          </button>
        ))}
        {tabs.length < 3 && (
          <button
            data-spatial-clickable="true"
            onClick={addTab}
            style={{ minHeight: 32, padding: '0 10px', borderRadius: 8, fontSize: 11 }}
          >
            {strings.browser.newTab}
          </button>
        )}
      </div>

      {/* Navigation & Address Bar */}
      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        <button
          data-spatial-clickable="true"
          disabled={activeTab.index <= 0}
          onClick={() => {
            if (activeTab.index > 0) {
              const nextIdx = activeTab.index - 1;
              updateTab(activeTab.id, { index: nextIdx, blocked: false });
              setInputUrl(activeTab.history[nextIdx]);
            }
          }}
          style={navBtnStyle}
        >
          ‹
        </button>
        <button
          data-spatial-clickable="true"
          disabled={activeTab.index >= activeTab.history.length - 1}
          onClick={() => {
            if (activeTab.index < activeTab.history.length - 1) {
              const nextIdx = activeTab.index + 1;
              updateTab(activeTab.id, { index: nextIdx, blocked: false });
              setInputUrl(activeTab.history[nextIdx]);
            }
          }}
          style={navBtnStyle}
        >
          ›
        </button>
        <button
          data-spatial-clickable="true"
          onClick={() => {
            updateTab(activeTab.id, { blocked: false });
            setReloadNonce((n) => n + 1);
          }}
          style={navBtnStyle}
        >
          ↻
        </button>
        <input
          value={inputUrl}
          onChange={(e) => setInputUrl(e.target.value)}
          onFocus={() =>
            store.setState({
              keyboardTarget: {
                id: 'browser_url',
                value: inputUrl,
                onChange: setInputUrl,
                onSubmit: () => navigate(inputUrl),
              },
            })
          }
          onKeyDown={(e) => {
            if (e.key === 'Enter') navigate(inputUrl);
          }}
          placeholder={strings.browser.placeholder}
          style={{
            flex: 1,
            minHeight: 34,
            padding: '0 10px',
            borderRadius: 8,
            border: '1px solid rgba(255,255,255,0.25)',
            fontSize: 12,
          }}
        />
        <button
          data-spatial-clickable="true"
          onClick={() => navigate(inputUrl)}
          style={{ minHeight: 34, padding: '0 10px', borderRadius: 8, fontSize: 12 }}
        >
          {strings.browser.go}
        </button>
      </div>

      {/* Viewport */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          borderRadius: 10,
          border: '1px solid rgba(255,255,255,0.18)',
          overflow: 'hidden',
          position: 'relative',
          backgroundColor: '#000000',
        }}
      >
        {activeTab.blocked ? (
          <div
            style={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
              textAlign: 'center',
              gap: 10,
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 500 }}>{strings.browser.blockedTitle}</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)' }}>
              {strings.browser.blockedDesc}
            </div>
            <button
              data-spatial-clickable="true"
              onClick={() => openSystemBrowser(currentUrl)}
              style={{
                minHeight: 42,
                padding: '0 14px',
                borderRadius: 999,
                border: '1px solid rgba(255,255,255,0.55)',
                fontSize: 12,
              }}
            >
              {strings.openInBrowser}
            </button>
          </div>
        ) : (
          <>
            <iframe
              key={`${activeTab.id}_${reloadNonce}_${currentUrl}`}
              src={currentUrl}
              title="Aether Browser"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              onLoad={(e) => {
                updateTab(activeTab.id, { loading: false });
                try {
                  // Cross-origin frame access throws if loaded; blank about:blank/error check
                  const doc = e.currentTarget.contentDocument;
                  if (doc && doc.body && doc.body.innerHTML === '' && currentUrl !== 'about:blank') {
                    updateTab(activeTab.id, { blocked: true });
                  }
                } catch {
                  // Cross-origin frame loaded successfully
                }
              }}
              onError={() => updateTab(activeTab.id, { blocked: true, loading: false })}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                backgroundColor: '#ffffff',
              }}
            />
            <button
              data-spatial-clickable="true"
              onClick={() => openSystemBrowser(currentUrl)}
              style={{
                position: 'absolute',
                right: 8,
                bottom: 8,
                minHeight: 30,
                padding: '0 10px',
                borderRadius: 999,
                backgroundColor: 'rgba(0,0,0,0.88)',
                border: '1px solid rgba(255,255,255,0.4)',
                fontSize: 11,
              }}
            >
              ↗ {strings.openInBrowser}
            </button>
          </>
        )}
      </div>
    </div>
  );
};

const navBtnStyle: React.CSSProperties = {
  minWidth: 32,
  height: 34,
  borderRadius: 8,
  fontSize: 15,
};

export default BrowserApp;
