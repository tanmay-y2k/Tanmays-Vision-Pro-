import React, { useState } from 'react';
import { getStrings } from '../../core/i18n';
import { storage } from '../../core/storage';
import { useStore } from '../../core/store';
import { AppComponentProps } from '../../launcher/appRegistry';

interface GalleryItem {
  id: string;
  src: string;
  createdAt: number;
  label: string;
}

const GalleryApp: React.FC<AppComponentProps> = () => {
  const lang = useStore((s) => s.settings.language);
  const strings = getStrings(lang);

  const [items, setItems] = useState<GalleryItem[]>(() =>
    storage.get<GalleryItem[]>('gallery_items', [])
  );
  const [selected, setSelected] = useState<GalleryItem | null>(null);

  const importPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const next = [
          { id: `imp_${Date.now()}`, src: reader.result, createdAt: Date.now(), label: 'Photo' },
          ...items,
        ].slice(0, 24);
        setItems(next);
        storage.set('gallery_items', next);
      }
    };
    reader.readAsDataURL(file);
  };

  const removeItem = (id: string) => {
    const next = items.filter((x) => x.id !== id);
    setItems(next);
    storage.set('gallery_items', next);
    if (selected?.id === id) setSelected(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: 10, gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)' }}>{items.length}</span>
        <label
          style={{
            minHeight: 30,
            padding: '0 10px',
            borderRadius: 8,
            border: '1px solid rgba(255,255,255,0.28)',
            fontSize: 11,
            display: 'inline-flex',
            alignItems: 'center',
            cursor: 'pointer',
          }}
        >
          + {strings.gallery.importImage}
          <input type="file" accept="image/*" onChange={importPhoto} style={{ display: 'none' }} />
        </label>
      </div>

      {selected ? (
        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <img
            src={selected.src}
            alt={selected.label}
            style={{
              flex: 1,
              minHeight: 0,
              width: '100%',
              objectFit: 'contain',
              borderRadius: 8,
              border: '1px solid rgba(255,255,255,0.2)',
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <button
              data-spatial-clickable="true"
              onClick={() => setSelected(null)}
              style={{ minHeight: 32, padding: '0 10px', borderRadius: 8, fontSize: 11 }}
            >
              ‹ {strings.back}
            </button>
            <button
              data-spatial-clickable="true"
              onClick={() => removeItem(selected.id)}
              style={{ minHeight: 32, padding: '0 10px', borderRadius: 8, fontSize: 11 }}
            >
              {strings.gallery.deleteItem}
            </button>
          </div>
        </div>
      ) : items.length === 0 ? (
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            fontSize: 12,
            color: 'rgba(255,255,255,0.55)',
            padding: 16,
          }}
        >
          {strings.gallery.empty}
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 6,
            overflowY: 'auto',
          }}
        >
          {items.map((item) => (
            <button
              key={item.id}
              data-spatial-clickable="true"
              onClick={() => setSelected(item)}
              style={{
                aspectRatio: '1',
                padding: 0,
                borderRadius: 8,
                overflow: 'hidden',
                border: '1px solid rgba(255,255,255,0.22)',
              }}
            >
              <img
                src={item.src}
                alt={item.label}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default GalleryApp;
