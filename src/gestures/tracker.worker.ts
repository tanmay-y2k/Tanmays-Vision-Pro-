import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

const CDN_WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm';
const CDN_MODEL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

let landmarker: HandLandmarker | null = null;
let activeDelegate: 'GPU' | 'CPU' | null = null;
let activeSource: 'local' | 'cdn' | null = null;
let initializing = false;

function formatError(err: unknown): string {
  if (err instanceof Error) return err.message || err.name;
  return String(err || 'Unknown worker error');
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
  const fileset = await FilesetResolver.forVisionTasks(wasmBase);
  return HandLandmarker.createFromOptions(fileset, {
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

async function initLandmarker(baseUrl: string): Promise<void> {
  if (landmarker || initializing) return;
  initializing = true;

  const cleanBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const localWasm = `${cleanBase}mediapipe/wasm`;
  const localModel = `${cleanBase}mediapipe/hand_landmarker.task`;

  try {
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
          landmarker = await createWithDelegate(candidate.wasm, candidate.model, delegate);
          activeDelegate = delegate;
          activeSource = candidate.source;
          self.postMessage({
            type: 'ready',
            ok: true,
            delegate,
            source: candidate.source,
          });
          return;
        } catch (err) {
          lastError = `${candidate.source}/${delegate}: ${formatError(err)}`;
        }
      }
    }

    self.postMessage({
      type: 'ready',
      ok: false,
      error: lastError || 'Failed to initialize HandLandmarker in worker',
    });
  } catch (err) {
    self.postMessage({
      type: 'ready',
      ok: false,
      error: formatError(err),
    });
  } finally {
    initializing = false;
  }
}

self.onmessage = async (ev: MessageEvent) => {
  const msg = ev.data;
  if (!msg) return;

  if (msg.type === 'init') {
    await initLandmarker(typeof msg.baseUrl === 'string' ? msg.baseUrl : './');
    return;
  }

  if (msg.type === 'frame') {
    const bitmap = msg.bitmap as ImageBitmap;
    const ts = msg.ts as number;
    if (!landmarker) {
      bitmap?.close?.();
      self.postMessage({
        type: 'result',
        landmarks: [],
        handednesses: [],
        confidence: 0,
        inferenceMs: 0,
        delegate: activeDelegate,
      });
      return;
    }

    const t0 = performance.now();
    try {
      const res = landmarker.detectForVideo(bitmap, ts);
      const inferenceMs = Math.round(performance.now() - t0);
      const landmarks = res.landmarks ?? [];
      const handednesses = res.handednesses?.map((h) => h?.[0]?.categoryName ?? null) ?? [];
      const confidence =
        res.handednesses?.[0]?.[0]?.score ?? (landmarks.length > 0 ? 0.85 : 0);

      self.postMessage({
        type: 'result',
        landmarks,
        handednesses,
        confidence,
        inferenceMs,
        delegate: activeDelegate,
        source: activeSource,
      });
    } catch (err) {
      self.postMessage({
        type: 'result',
        landmarks: [],
        handednesses: [],
        confidence: 0,
        inferenceMs: Math.round(performance.now() - t0),
        delegate: activeDelegate,
        error: formatError(err),
      });
    } finally {
      bitmap?.close?.();
    }
  }
};
