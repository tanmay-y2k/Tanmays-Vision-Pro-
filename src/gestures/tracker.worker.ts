import type { HandLandmarker } from '@mediapipe/tasks-vision';

let landmarker: HandLandmarker | null = null;
let initializing = false;

const WASM_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

async function initLandmarker(): Promise<void> {
  if (landmarker || initializing) return;
  initializing = true;
  try {
    const vision = await import('@mediapipe/tasks-vision');
    const fileset = await vision.FilesetResolver.forVisionTasks(WASM_CDN);
    try {
      landmarker = await vision.HandLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: MODEL_URL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
    } catch {
      // Fallback to CPU delegate on low-end GPUs
      landmarker = await vision.HandLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: MODEL_URL,
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
    }
    self.postMessage({ type: 'ready', ok: true });
  } catch (err) {
    self.postMessage({
      type: 'ready',
      ok: false,
      error: err instanceof Error ? err.message : 'HandLandmarker init failed',
    });
  } finally {
    initializing = false;
  }
}

self.onmessage = async (ev: MessageEvent) => {
  const msg = ev.data;
  if (!msg) return;

  if (msg.type === 'init') {
    await initLandmarker();
    return;
  }

  if (msg.type === 'frame') {
    const bitmap = msg.bitmap as ImageBitmap;
    const ts = msg.ts as number;
    if (!landmarker) {
      bitmap?.close?.();
      self.postMessage({ type: 'result', landmarks: [], confidence: 0, inferenceMs: 0 });
      return;
    }
    const t0 = performance.now();
    try {
      const res = landmarker.detectForVideo(bitmap, ts);
      const inferenceMs = Math.round(performance.now() - t0);
      const confidence = res.handednesses?.[0]?.[0]?.score ?? (res.landmarks?.length ? 0.85 : 0);
      const handednesses =
        res.handednesses?.map((h) => h?.[0]?.categoryName ?? null) ?? [];
      self.postMessage({
        type: 'result',
        landmarks: res.landmarks ?? [],
        handednesses,
        confidence,
        inferenceMs,
      });
    } catch {
      self.postMessage({ type: 'result', landmarks: [], confidence: 0, inferenceMs: 0 });
    } finally {
      bitmap?.close?.();
    }
  }
};
