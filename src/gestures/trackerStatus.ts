import { useEffect, useState } from 'react';

export interface TrackerStatusSnapshot {
  camera: boolean;
  modelLoaded: boolean;
  modelState: 'idle' | 'loading' | 'loaded' | 'failed';
  delegate: 'GPU' | 'CPU' | null;
  source: 'local' | 'cdn' | null;
  thread: 'worker' | 'main' | null;
  hands: number;
  inferenceMs: number;
  error: string;
}

class TrackerStatusStore {
  private snapshot: TrackerStatusSnapshot = {
    camera: false,
    modelLoaded: false,
    modelState: 'idle',
    delegate: null,
    source: null,
    thread: null,
    hands: 0,
    inferenceMs: 0,
    error: '',
  };

  private listeners = new Set<() => void>();

  get(): TrackerStatusSnapshot {
    return this.snapshot;
  }

  set(patch: Partial<TrackerStatusSnapshot>): void {
    const next = { ...this.snapshot, ...patch };
    const changed =
      next.camera !== this.snapshot.camera ||
      next.modelLoaded !== this.snapshot.modelLoaded ||
      next.modelState !== this.snapshot.modelState ||
      next.delegate !== this.snapshot.delegate ||
      next.source !== this.snapshot.source ||
      next.thread !== this.snapshot.thread ||
      next.hands !== this.snapshot.hands ||
      next.inferenceMs !== this.snapshot.inferenceMs ||
      next.error !== this.snapshot.error;

    if (!changed) return;
    this.snapshot = next;
    this.listeners.forEach((l) => l());
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

export const trackerStatus = new TrackerStatusStore();

export function useTrackerStatus(): TrackerStatusSnapshot {
  const [snap, setSnap] = useState<TrackerStatusSnapshot>(() => trackerStatus.get());

  useEffect(() => {
    setSnap(trackerStatus.get());
    return trackerStatus.subscribe(() => setSnap(trackerStatus.get()));
  }, []);

  return snap;
}
