import React from 'react';
import { useStore } from '../core/store';
import { useTrackerStatus } from '../gestures/trackerStatus';

export const TrackerStatusPanel: React.FC = () => {
  const status = useTrackerStatus();
  const debug = useStore((s) => s.settings.debug);

  const shouldShow =
    !status.camera ||
    !status.modelLoaded ||
    status.thread === 'main' ||
    Boolean(status.error) ||
    debug;

  if (!shouldShow) return null;

  const modelLabel =
    status.modelState === 'loaded'
      ? `loaded (${status.source ?? 'local'}, ${status.delegate ?? 'CPU'})`
      : status.modelState === 'loading'
      ? 'loading...'
      : status.modelState === 'failed'
      ? 'failed'
      : 'idle';

  const threadLabel =
    status.thread === 'main'
      ? 'main (slow)'
      : status.thread === 'worker'
      ? 'worker'
      : '—';

  return (
    <div
      style={{
        position: 'fixed',
        left: 10,
        bottom: 10,
        zIndex: 2147483001,
        pointerEvents: 'none',
        padding: '7px 10px',
        borderRadius: 8,
        backgroundColor: 'rgba(0, 0, 0, 0.88)',
        border: '1px solid rgba(255, 255, 255, 0.28)',
        fontFamily: 'monospace',
        fontSize: 10.5,
        lineHeight: 1.45,
        color: '#ffffff',
        maxWidth: 'calc(100vw - 20px)',
      }}
    >
      <div>camera: {status.camera ? 'yes' : 'no'}</div>
      <div>model: {modelLabel}</div>
      <div>thread: {threadLabel}</div>
      <div>
        hands: {status.hands} | inference: {status.inferenceMs} ms
      </div>
      {status.error && (
        <div
          style={{
            color: '#ff5f5f',
            marginTop: 2,
            wordBreak: 'break-word',
          }}
        >
          err: {status.error}
        </div>
      )}
    </div>
  );
};
