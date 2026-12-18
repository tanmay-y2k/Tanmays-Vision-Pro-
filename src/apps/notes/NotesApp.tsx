import React, { useEffect, useState } from 'react';
import { getStrings } from '../../core/i18n';
import { storage } from '../../core/storage';
import { store, useStore } from '../../core/store';
import { AppComponentProps } from '../../launcher/appRegistry';

interface NoteItem {
  id: string;
  text: string;
  updatedAt: number;
}

const NotesApp: React.FC<AppComponentProps> = () => {
  const lang = useStore((s) => s.settings.language);
  const strings = getStrings(lang);

  const [notes, setNotes] = useState<NoteItem[]>(() =>
    storage.get<NoteItem[]>('notes_list', [{ id: 'n1', text: '', updatedAt: Date.now() }])
  );
  const [activeId, setActiveId] = useState<string>(notes[0]?.id ?? 'n1');

  useEffect(() => {
    storage.set('notes_list', notes);
  }, [notes]);

  const activeNote = notes.find((n) => n.id === activeId) ?? notes[0];

  const updateActiveText = (text: string) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === activeNote.id ? { ...n, text, updatedAt: Date.now() } : n))
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: 8, gap: 6 }}>
      <div style={{ display: 'flex', gap: 4, alignItems: 'center', overflowX: 'auto' }}>
        {notes.map((n, i) => (
          <button
            key={n.id}
            data-spatial-clickable="true"
            onClick={() => setActiveId(n.id)}
            style={{
              minHeight: 30,
              padding: '0 8px',
              borderRadius: 6,
              fontSize: 11,
              border:
                n.id === activeNote.id
                  ? '1px solid rgba(255,255,255,0.65)'
                  : '1px solid rgba(255,255,255,0.2)',
              whiteSpace: 'nowrap',
            }}
          >
            #{i + 1}
          </button>
        ))}
        <button
          data-spatial-clickable="true"
          onClick={() => {
            const created = { id: `n_${Date.now()}`, text: '', updatedAt: Date.now() };
            setNotes((prev) => [...prev, created]);
            setActiveId(created.id);
          }}
          style={{ minHeight: 30, padding: '0 8px', borderRadius: 6, fontSize: 11 }}
        >
          {strings.notes.newNote}
        </button>
        <button
          data-spatial-clickable="true"
          onClick={() =>
            store.setState({
              keyboardTarget: {
                id: `note_${activeNote.id}`,
                value: activeNote.text,
                onChange: updateActiveText,
              },
            })
          }
          style={{
            marginLeft: 'auto',
            minHeight: 30,
            padding: '0 8px',
            borderRadius: 6,
            fontSize: 11,
            border: '1px solid rgba(255,255,255,0.4)',
          }}
        >
          ⌨ {strings.notes.keyboard}
        </button>
      </div>

      <textarea
        value={activeNote.text}
        onChange={(e) => updateActiveText(e.target.value)}
        placeholder={strings.notes.placeholder}
        style={{
          flex: 1,
          width: '100%',
          resize: 'none',
          border: '1px solid rgba(255,255,255,0.2)',
          borderRadius: 10,
          padding: 10,
          fontSize: 13,
          lineHeight: 1.5,
          outline: 'none',
          backgroundColor: 'rgba(255,255,255,0.02)',
        }}
      />
    </div>
  );
};

export default NotesApp;
