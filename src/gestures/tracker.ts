import { cameraManager } from '../camera/camera';
import { getTierProfile } from '../core/device';
import { sharedLoop } from '../core/loop';
import { LandmarkPoint, store } from '../core/store';
import { CalibrationSession } from './calibration';
import { GestureClassifier } from './classifier';
import { landmarkerEngine } from './landmarkerEngine';
import { trackerStatus } from './trackerStatus';

const WORKER_READY_TIMEOUT_MS = 8000;
const MAIN_FALLBACK_MAX_FPS = 5;

class HandTracker {
  private worker: Worker | null = null;
  private workerReady = false;
  private workerBusy = false;
  private workerTimeoutId: number | null = null;
  private useMainFallback = false;

  private running = false;
  private unsubLoop: (() => void) | null = null;
  private lastInferTime = 0;
  private lastTimestamp = 0;
  private lastHandSeenTime = 0;
  private lastInferenceMs = 0;

  public classifier = new GestureClassifier();
  private calibSession: CalibrationSession | null = null;
  private calibPhase: 'open' | 'pinch' | 'steady' = 'open';

  startCalibrationSession(phase: 'open' | 'pinch' | 'steady'): CalibrationSession {
    this.calibSession = new CalibrationSession();
    this.calibPhase = phase;
    return this.calibSession;
  }

  setCalibrationPhase(phase: 'open' | 'pinch' | 'steady'): void {
    this.calibPhase = phase;
  }

  stopCalibrationSession(): void {
    this.calibSession = null;
    this.classifier.reloadCalibration();
  }

  preloadWorker(): void {
    if (!this.worker && !this.useMainFallback) {
      this.initWorker();
    }
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastHandSeenTime = performance.now();

    if (!this.worker && !this.useMainFallback) {
      this.initWorker();
    }

    this.unsubLoop = sharedLoop.subscribe((now) => {
      this.tick(now);
    });
  }

  stop(): void {
    this.running = false;
    this.unsubLoop?.();
    this.unsubLoop = null;
    this.clearWorkerTimeout();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.workerReady = false;
    this.workerBusy = false;
  }

  private clearWorkerTimeout(): void {
    if (this.workerTimeoutId !== null) {
      window.clearTimeout(this.workerTimeoutId);
      this.workerTimeoutId = null;
    }
  }

  private fallbackToMainThread(reason: string): void {
    if (this.useMainFallback) return;
    this.useMainFallback = true;
    this.clearWorkerTimeout();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.workerReady = false;
    this.workerBusy = false;

    trackerStatus.set({
      thread: 'main',
      error: reason,
    });

    void landmarkerEngine.ensureLoaded().then((lm) => {
      if (lm) {
        trackerStatus.set({ thread: 'main' });
        store.updateHandsDirect(store.getState().hand, store.getState().secondHand, {
          workerActive: false,
        });
      }
    });
  }

  private initWorker(): void {
    if (this.worker || this.useMainFallback) return;

    trackerStatus.set({
      modelState: 'loading',
      modelLoaded: false,
      thread: 'worker',
      error: '',
    });

    try {
      // Classic Web Worker (IIFE) — NO { type: 'module' } so MediaPipe importScripts works
      this.worker = new Worker(new URL('./tracker.worker.ts', import.meta.url));

      this.workerTimeoutId = window.setTimeout(() => {
        if (!this.workerReady) {
          this.fallbackToMainThread('Worker timeout (8s) -> main thread');
        }
      }, WORKER_READY_TIMEOUT_MS);

      this.worker.onmessage = (ev: MessageEvent) => {
        const msg = ev.data;
        if (!msg) return;

        if (msg.type === 'ready') {
          this.clearWorkerTimeout();
          if (msg.ok) {
            this.workerReady = true;
            trackerStatus.set({
              modelLoaded: true,
              modelState: 'loaded',
              delegate: msg.delegate ?? 'CPU',
              source: msg.source ?? 'local',
              thread: 'worker',
              error: '',
            });
            store.updateHandsDirect(store.getState().hand, store.getState().secondHand, {
              workerActive: true,
            });
          } else {
            this.fallbackToMainThread(msg.error || 'Worker init failed');
          }
          return;
        }

        if (msg.type === 'result') {
          this.workerBusy = false;
          if (msg.error) {
            trackerStatus.set({ error: `Worker: ${msg.error}` });
          }
          this.handleDetectionResult(
            (msg.landmarks ?? []) as LandmarkPoint[][],
            (msg.handednesses ?? []) as (('Left' | 'Right') | null)[],
            msg.confidence ?? 0,
            msg.inferenceMs ?? 0,
            msg.delegate ?? null,
            true
          );
        }
      };

      this.worker.onerror = (ev) => {
        this.workerBusy = false;
        const msg = ev?.message || 'Worker error';
        this.fallbackToMainThread(`Worker error: ${msg}`);
      };

      const baseUrl = new URL(import.meta.env.BASE_URL || './', window.location.href).href;
      this.worker.postMessage({ type: 'init', baseUrl });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Worker unsupported';
      this.fallbackToMainThread(msg);
    }
  }

  private handleDetectionResult(
    landmarks: LandmarkPoint[][],
    handednesses: (('Left' | 'Right') | null)[],
    confidence: number,
    inferenceMs: number,
    delegate: 'GPU' | 'CPU' | null,
    isWorker: boolean
  ): void {
    const now = performance.now();
    this.lastInferenceMs = inferenceMs;

    if (landmarks.length > 0) {
      this.lastHandSeenTime = now;
      if (this.calibSession) {
        this.calibSession.addSample(this.calibPhase, landmarks[0]);
      }
    }

    const video = cameraManager.getVideoElement();
    const vw = video?.videoWidth || 640;
    const vh = video?.videoHeight || 480;

    const { primary, secondary } = this.classifier.process(
      landmarks,
      now,
      confidence,
      vw,
      vh,
      handednesses
    );

    const idleMode = now - this.lastHandSeenTime > 2000;
    trackerStatus.set({
      camera: true,
      hands: landmarks.length,
      inferenceMs,
      ...(delegate ? { delegate } : {}),
    });

    const state = store.getState();
    const profile = getTierProfile(state.settings.qualityTier, state.settings.lowPower);
    const effectiveFps = isWorker
      ? idleMode
        ? profile.idleInferFps
        : profile.activeInferFps
      : MAIN_FALLBACK_MAX_FPS;

    store.updateHandsDirect(primary, secondary, {
      fps: sharedLoop.currentFps,
      inferenceMs: this.lastInferenceMs,
      effectiveDetectFps: effectiveFps,
      idleMode,
      workerActive: isWorker,
    });
  }

  private tick(now: number): void {
    if (document.hidden || !this.running) return;

    const state = store.getState();
    const profile = getTierProfile(state.settings.qualityTier, state.settings.lowPower);
    const idleMode = now - this.lastHandSeenTime > 2000;
    const tierFps = idleMode ? profile.idleInferFps : profile.activeInferFps;
    const targetFps = this.useMainFallback ? Math.min(MAIN_FALLBACK_MAX_FPS, tierFps) : tierFps;
    const intervalMs = 1000 / Math.max(1, targetFps);

    if (now - this.lastInferTime < intervalMs) return;

    const video = cameraManager.getVideoElement();
    if (!video || video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0) {
      store.updateHandsDirect(state.hand, state.secondHand, {
        fps: sharedLoop.currentFps,
        effectiveDetectFps: targetFps,
        idleMode,
      });
      return;
    }

    // Primary path: Classic Web Worker with zero-copy small ImageBitmap and frame-drop backpressure
    if (!this.useMainFallback) {
      if (!this.worker || !this.workerReady || this.workerBusy) {
        // Drop frame — never queue!
        return;
      }

      this.lastInferTime = now;
      this.workerBusy = true;

      const ts = Math.max(this.lastTimestamp + 1, Math.round(now));
      this.lastTimestamp = ts;

      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const resizeWidth = vw >= vh ? 256 : Math.max(128, Math.round(192 * (vw / vh)));
      const resizeHeight = vw >= vh ? Math.max(128, Math.round(256 * (vh / vw))) : 192;

      createImageBitmap(video, {
        resizeWidth,
        resizeHeight,
        resizeQuality: 'low',
      })
        .then((bitmap) => {
          if (!this.worker || !this.running || !this.workerReady) {
            bitmap.close();
            this.workerBusy = false;
            return;
          }
          this.worker.postMessage({ type: 'frame', bitmap, ts }, [bitmap]);
        })
        .catch((err) => {
          this.workerBusy = false;
          const msg = err instanceof Error ? err.message : 'createImageBitmap failed';
          trackerStatus.set({ error: msg });
        });
      return;
    }

    // Fallback path: Main thread capped at max 5 fps
    const landmarker = landmarkerEngine.getLandmarker();
    if (!landmarker) return;

    this.lastInferTime = now;
    const ts = Math.max(this.lastTimestamp + 1, Math.round(now));
    this.lastTimestamp = ts;

    try {
      const t0 = performance.now();
      const res = landmarker.detectForVideo(video, ts);
      const inferenceMs = Math.round(performance.now() - t0);
      const landmarks = (res.landmarks ?? []) as LandmarkPoint[][];
      const handednesses = (res.handednesses?.map((h) => h?.[0]?.categoryName ?? null) ?? []) as (
        | 'Left'
        | 'Right'
        | null
      )[];
      const confidence =
        res.handednesses?.[0]?.[0]?.score ?? (landmarks.length > 0 ? 0.85 : 0);

      this.handleDetectionResult(
        landmarks,
        handednesses,
        confidence,
        inferenceMs,
        trackerStatus.get().delegate,
        false
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err || 'detectForVideo failed');
      trackerStatus.set({ error: `Detect: ${msg}` });
    }
  }
}

export const handTracker = new HandTracker();
