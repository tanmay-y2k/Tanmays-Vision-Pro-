import React, { useEffect, useRef } from 'react';
import { cameraManager } from '../../camera/camera';
import { getStrings } from '../../core/i18n';
import { storage } from '../../core/storage';
import { store, useStore } from '../../core/store';
import { AppComponentProps } from '../../launcher/appRegistry';

const CameraApp: React.FC<AppComponentProps> = () => {
  const lang = useStore((s) => s.settings.language);
  const cameraStatus = useStore((s) => s.cameraStatus);
  const cameraFacing = useStore((s) => s.settings.cameraFacing);
  const strings = getStrings(lang);
  const previewRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    return cameraManager.subscribe((stream) => {
      if (previewRef.current) {
        previewRef.current.srcObject = stream;
        previewRef.current.play().catch(() => {});
      }
    });
  }, []);

  const capture = () => {
    const dataUrl = cameraManager.captureSnapshot();
    if (!dataUrl) {
      store.showToast(strings.cameraApp.noStream);
      return;
    }
    const items = storage.get<{ id: string; src: string; createdAt: number; label: string }[]>(
      'gallery_items',
      []
    );
    items.unshift({
      id: `cam_${Date.now()}`,
      src: dataUrl,
      createdAt: Date.now(),
      label: 'Camera',
    });
    storage.set('gallery_items', items.slice(0, 24));
    store.showToast(strings.cameraApp.savedToast);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: 10, gap: 8 }}>
      <div
        style={{
          flex: 1,
          minHeight: 0,
          borderRadius: 10,
          border: '1px solid rgba(255,255,255,0.2)',
          overflow: 'hidden',
          backgroundColor: '#000',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {cameraStatus === 'granted' ? (
          <video
            ref={previewRef}
            muted
            playsInline
            autoPlay
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: cameraFacing === 'user' ? 'scaleX(-1)' : 'none',
            }}
          />
        ) : (
          <div style={{ padding: 14, textAlign: 'center', fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
            {strings.cameraApp.noStream}
          </div>
        )}
      </div>

      <button
        data-spatial-clickable="true"
        onClick={capture}
        style={{
          minHeight: 42,
          borderRadius: 999,
          border: '1px solid rgba(255,255,255,0.5)',
          fontSize: 12,
        }}
      >
        ◉ {strings.cameraApp.capture}
      </button>
    </div>
  );
};

export default CameraApp;
