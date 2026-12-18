import { cameraManager } from '../camera/camera';
import { getTierProfile } from '../core/device';
import { sharedLoop } from '../core/loop';
import { LandmarkPoint, store } from '../core/store';
import { CalibrationSession } from './calibration';
import { GestureClassifier } from './classifier';

class HandTracker {
  private worker: Worker | null = null;
  private workerReady = false;
  private workerBusy = false;
  private running = false;
  private unsubLoop: (() => void) | null = null;
  private lastInferTime = 0;
  private lastHandSeenTime = 0;
  private lastInferenceMs = 0;
  private captureCanvas: HTMLCanvasElement | null = null;
  private captureCtx: CanvasRenderingContext2D | null = null;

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

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastHandSeenTime = performance.now();

    this.initWorker();
    this.unsubLoop = sharedLoop.subscribe((now) => {
      this.tick(now);
    });
  }

  stop(): void {
    this.running = false;
    this.unsubLoop?.();
    this.unsubLoop = null;
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.workerReady = false;
    this.workerBusy = false;
  }

  private initWorker(): void {
    if (this.worker) return;
    try {
      this.worker = new Worker(new URL('./tracker.worker.ts', import.meta.url), {
        type: 'module',
      });
      this.worker.onmessage = (ev: MessageEvent) => {
        const msg = ev.data;
        if (!msg) return;
        if (msg.type === 'ready') {
          this.workerReady = !!msg.ok;
          store.updateHandsDirect(store.getState().hand, store.getState().secondHand, {
            workerActive: !!msg.ok,
          });
          return;
        }
        if (msg.type === 'result') {
          this.workerBusy = false;
          this.lastInferenceMs = msg.inferenceMs ?? 0;
          const landmarks = (msg.landmarks ?? []) as LandmarkPoint[][];
          const handednesses = (msg.handednesses ?? []) as (('Left' | 'Right') | null)[];
          const now = performance.now();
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
            msg.confidence ?? 0,
            vw,
            vh,
            handednesses
          );
          const idleMode = now - this.lastHandSeenTime > 2000;
          store.updateHandsDirect(primary, secondary, {
            fps: sharedLoop.currentFps,
            inferenceMs: this.lastInferenceMs,
            idleMode,
          });
        }
      };
      this.worker.onerror = () => {
        this.workerBusy = false;
        this.workerReady = false;
      };
      this.worker.postMessage({ type: 'init' });
    } catch {
      this.workerReady = false;
    }
  }

  private tick(now: number): void {
    if (document.hidden) return;
    const state = store.getState();
    const profile = getTierProfile(state.settings.qualityTier, state.settings.lowPower);
    const idleMode = now - this.lastHandSeenTime > 2000;
    const targetFps = idleMode ? profile.idleInferFps : profile.activeInferFps;
    const intervalMs = 1000 / Math.max(1, targetFps);

    // Always update FPS counter smoothly
    if (now - this.lastInferTime < intervalMs) return;

    const video = cameraManager.getVideoElement();
    if (!video || video.readyState < 2 || video.videoWidth === 0) {
      store.updateHandsDirect(state.hand, state.secondHand, {
        fps: sharedLoop.currentFps,
        effectiveDetectFps: targetFps,
        idleMode,
      });
      return;
    }

    if (!this.worker || !this.workerReady || this.workerBusy) {
      return;
    }

    this.lastInferTime = now;
    this.workerBusy = true;

    const w = profile.cameraWidth;
    const h = profile.cameraHeight;

    if (!this.captureCanvas) {
      this.captureCanvas = document.createElement('canvas');
      this.captureCtx = this.captureCanvas.getContext('2d', { willReadFrequently: false });
    }
    if (this.captureCanvas.width !== w || this.captureCanvas.height !== h) {
      this.captureCanvas.width = w;
      this.captureCanvas.height = h;
    }

    if (this.captureCtx) {
      this.captureCtx.drawImage(video, 0, 0, w, h);
      createImageBitmap(this.captureCanvas)
        .then((bitmap) => {
          if (!this.worker || !this.running) {
            bitmap.close();
            this.workerBusy = false;
            return;
          }
          this.worker.postMessage({ type: 'frame', bitmap, ts: now }, [bitmap]);
          store.updateHandsDirect(store.getState().hand, store.getState().secondHand, {
            fps: sharedLoop.currentFps,
            effectiveDetectFps: targetFps,
            idleMode,
          });
        })
        .catch(() => {
          this.workerBusy = false;
        });
    } else {
      this.workerBusy = false;
    }
  }
}

export const handTracker = new HandTracker();
