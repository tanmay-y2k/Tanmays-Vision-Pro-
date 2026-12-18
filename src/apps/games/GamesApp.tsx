import React, { useState } from 'react';
import { getStrings } from '../../core/i18n';
import { useStore } from '../../core/store';
import { AppComponentProps } from '../../launcher/appRegistry';
import { BreakoutGame } from './BreakoutGame';
import { FlappyHandGame } from './FlappyHandGame';
import { SnakeGame } from './SnakeGame';

type GameTab = 'snake' | 'breakout' | 'flappy';

const GamesApp: React.FC<AppComponentProps> = ({ focused }) => {
  const lang = useStore((s) => s.settings.language);
  const strings = getStrings(lang);
  const [tab, setTab] = useState<GameTab>('snake');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: 10, gap: 8 }}>
      <div style={{ display: 'flex', gap: 6 }}>
        {(
          [
            ['snake', strings.games.snake],
            ['breakout', strings.games.breakout],
            ['flappy', strings.games.flappy],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            data-spatial-clickable="true"
            onClick={() => setTab(id)}
            style={{
              flex: 1,
              minHeight: 32,
              borderRadius: 8,
              fontSize: 11,
              border: tab === id ? '1px solid #fff' : '1px solid rgba(255,255,255,0.2)',
              backgroundColor: tab === id ? 'rgba(255,255,255,0.14)' : 'transparent',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, minHeight: 0, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        {tab === 'snake' && <SnakeGame focused={focused} />}
        {tab === 'breakout' && <BreakoutGame focused={focused} />}
        {tab === 'flappy' && <FlappyHandGame focused={focused} />}
      </div>
    </div>
  );
};

export default GamesApp;
