import type { HandLandmarker } from '@mediapipe/tasks-vision';
import { trackerStatus } from './trackerStatus';

const CDN_WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm';
const CDN_MODEL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

function formatError(err: unknown): string {
  if (err instanceof Error) return err.message || err.name;
  return String(err || 'Unknown error');
}

async function localModelExists(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (res.ok) return true;
    if (res.status === 405) {
      const getRes = await fetch(url, { headers: { Range: 'bytes=0-15' } });
      return getRes.ok;
    }
    return false;
  } catch {
    return false;
  }
}

async function createWithDelegate(
  wasmBase: string,
  modelPath: string,
  delegate: 'GPU' | 'CPU'
): Promise<HandLandmarker> {
  const vision = await import('@mediapipe/tasks-vision');
  const fileset = await vision.FilesetResolver.forVisionTasks(wasmBase);
  return vision.HandLandmarker.createFromOptions(fileset, {
    baseOptions: {
      modelAssetPath: modelPath,
      delegate,
    },
    runningMode: 'VIDEO',
    numHands: 1,
    minHandDetectionConfidence: 0.5,
    minHandPresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });
}

class LandmarkerEngine {
  private instance: HandLandmarker | null = null;
  private loadingPromise: Promise<HandLandmarker | null> | null = null;

  getLandmarker(): HandLandmarker | null {
    return this.instance;
  }

  async ensureLoaded(): Promise<HandLandmarker | null> {
    if (this.instance) return this.instance;
    if (this.loadingPromise) return this.loadingPromise;

    this.loadingPromise = this.loadInternal().finally(() => {
      this.loadingPromise = null;
    });
    return this.loadingPromise;
  }

  private async loadInternal(): Promise<HandLandmarker | null> {
    trackerStatus.set({
      modelState: 'loading',
      modelLoaded: false,
      error: '',
    });

    const base = import.meta.env.BASE_URL || './';
    const localWasm = `${base}mediapipe/wasm`;
    const localModel = `${base}mediapipe/hand_landmarker.task`;

    const hasLocal = await localModelExists(localModel);
    const candidates: Array<{ source: 'local' | 'cdn'; wasm: string; model: string }> = hasLocal
      ? [
          { source: 'local', wasm: localWasm, model: localModel },
          { source: 'cdn', wasm: CDN_WASM, model: CDN_MODEL },
        ]
      : [{ source: 'cdn', wasm: CDN_WASM, model: CDN_MODEL }];

    let lastError = '';

    for (const candidate of candidates) {
      for (const delegate of ['GPU', 'CPU'] as const) {
        try {
          const lm = await createWithDelegate(candidate.wasm, candidate.model, delegate);
          this.instance = lm;
          trackerStatus.set({
            modelLoaded: true,
            modelState: 'loaded',
            delegate,
            source: candidate.source,
            error: '',
          });
          return lm;
        } catch (err) {
          lastError = `${candidate.source}/${delegate}: ${formatError(err)}`;
          trackerStatus.set({ error: lastError });
        }
      }
    }

    trackerStatus.set({
      modelLoaded: false,
      modelState: 'failed',
      delegate: null,
      source: null,
      error: lastError || 'Failed to load HandLandmarker',
    });
    return null;
  }

  dispose(): void {
    if (this.instance) {
      try {
        this.instance.close();
      } catch (err) {
        trackerStatus.set({ error: formatError(err) });
      }
      this.instance = null;
    }
    trackerStatus.set({
      modelLoaded: false,
      modelState: 'idle',
      delegate: null,
      source: null,
      hands: 0,
    });
  }
}

export const landmarkerEngine = new LandmarkerEngine();
