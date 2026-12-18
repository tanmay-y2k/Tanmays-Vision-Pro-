import React, { useRef, useState } from 'react';
import { getStrings } from '../../core/i18n';
import { store, useStore } from '../../core/store';
import { AppComponentProps } from '../../launcher/appRegistry';

const VideoApp: React.FC<AppComponentProps> = () => {
  const lang = useStore((s) => s.settings.language);
  const strings = getStrings(lang);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [src, setSrc] = useState<string>('');
  const [urlInput, setUrlInput] = useState('');
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [rate, setRate] = useState(1);

  const swipeStartRef = useRef<{ x: number; time: number } | null>(null);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v || !src) return;
    if (v.paused) {
      v.play().then(() => setPlaying(true)).catch(() => {});
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objUrl = URL.createObjectURL(file);
    setSrc(objUrl);
    setPlaying(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: 8, gap: 6 }}>
      {/* Source Picker */}
      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        <label
          style={{
            minHeight: 32,
            padding: '0 10px',
            borderRadius: 8,
            border: '1px solid rgba(255,255,255,0.28)',
            display: 'inline-flex',
            alignItems: 'center',
            fontSize: 11,
            cursor: 'pointer',
          }}
        >
          {strings.video.loadFile}
          <input type="file" accept="video/*" onChange={handleFile} style={{ display: 'none' }} />
        </label>
        <input
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          onFocus={() =>
            store.setState({
              keyboardTarget: {
                id: 'video_url',
                value: urlInput,
                onChange: setUrlInput,
                onSubmit: () => setSrc(urlInput.trim()),
              },
            })
          }
          placeholder={strings.video.urlPlaceholder}
          style={{
            flex: 1,
            minHeight: 32,
            padding: '0 8px',
            borderRadius: 8,
            border: '1px solid rgba(255,255,255,0.22)',
            fontSize: 11,
          }}
        />
        <button
          data-spatial-clickable="true"
          onClick={() => urlInput.trim() && setSrc(urlInput.trim())}
          style={{ minHeight: 32, padding: '0 10px', borderRadius: 8, fontSize: 11 }}
        >
          {strings.video.loadUrl}
        </button>
      </div>

      {/* Video Surface with Horizontal Swipe-to-Seek */}
      <div
        onPointerDown={(e) => {
          swipeStartRef.current = {
            x: e.clientX,
            time: videoRef.current?.currentTime ?? 0,
          };
        }}
        onPointerMove={(e) => {
          const s = swipeStartRef.current;
          const v = videoRef.current;
          if (!s || !v || !duration) return;
          const dx = e.clientX - s.x;
          if (Math.abs(dx) > 12) {
            const target = Math.max(0, Math.min(duration, s.time + dx * 0.08));
            v.currentTime = target;
            setCurrentTime(target);
          }
        }}
        onPointerUp={() => {
          swipeStartRef.current = null;
        }}
        style={{
          flex: 1,
          minHeight: 0,
          borderRadius: 10,
          border: '1px solid rgba(255,255,255,0.2)',
          backgroundColor: '#000000',
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {src ? (
          <video
            ref={videoRef}
            src={src}
            playsInline
            onClick={togglePlay}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
            onEnded={() => setPlaying(false)}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        ) : (
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)', textAlign: 'center', padding: 12 }}>
            {strings.video.swipeSeekHint}
          </div>
        )}
      </div>

      {/* Transport Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
        <button
          data-spatial-clickable="true"
          onClick={togglePlay}
          style={{ minWidth: 36, height: 32, borderRadius: 8 }}
        >
          {playing ? '❚❚' : '▶'}
        </button>
        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.1}
          value={currentTime}
          onChange={(e) => {
            const val = Number(e.target.value);
            if (videoRef.current) videoRef.current.currentTime = val;
            setCurrentTime(val);
          }}
          className="aether-mono-slider"
          style={{ flex: 1 }}
        />
        <span style={{ minWidth: 36, textAlign: 'right', color: 'rgba(255,255,255,0.7)' }}>
          {Math.floor(currentTime)}s
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: 11 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>Vol</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => {
              const v = Number(e.target.value);
              setVolume(v);
              if (videoRef.current) videoRef.current.volume = v;
            }}
            className="aether-mono-slider"
            style={{ width: 70 }}
          />
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {[0.5, 1, 1.5, 2].map((r) => (
            <button
              key={r}
              data-spatial-clickable="true"
              onClick={() => {
                setRate(r);
                if (videoRef.current) videoRef.current.playbackRate = r;
              }}
              style={{
                minHeight: 28,
                padding: '0 7px',
                borderRadius: 6,
                border: rate === r ? '1px solid #fff' : '1px solid rgba(255,255,255,0.2)',
                fontSize: 11,
              }}
            >
              {r}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default VideoApp;
