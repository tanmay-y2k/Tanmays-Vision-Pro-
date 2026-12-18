import { cameraManager } from '../camera/camera';
import { getTierProfile } from '../core/device';
import { sharedLoop } from '../core/loop';
import { LandmarkPoint, store } from '../core/store';
import { CalibrationSession } from './calibration';
import { GestureClassifier } from './classifier';
import { landmarkerEngine } from './landmarkerEngine';
import { trackerStatus } from './trackerStatus';

class HandTracker {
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

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastHandSeenTime = performance.now();

    void landmarkerEngine.ensureLoaded().then((lm) => {
      if (lm && this.running) {
        store.updateHandsDirect(store.getState().hand, store.getState().secondHand, {
          workerActive: true,
        });
      }
    });

    this.unsubLoop = sharedLoop.subscribe((now) => {
      this.tick(now);
    });
  }

  stop(): void {
    this.running = false;
    this.unsubLoop?.();
    this.unsubLoop = null;
  }

  private tick(now: number): void {
    if (document.hidden || !this.running) return;

    const state = store.getState();
    const profile = getTierProfile(state.settings.qualityTier, state.settings.lowPower);
    const idleMode = now - this.lastHandSeenTime > 2000;
    const targetFps = idleMode ? profile.idleInferFps : profile.activeInferFps;
    const intervalMs = 1000 / Math.max(1, targetFps);

    if (now - this.lastInferTime < intervalMs) return;

    const video = cameraManager.getVideoElement();
    if (!video || video.readyState < 2 || video.videoWidth <= 0) {
      store.updateHandsDirect(state.hand, state.secondHand, {
        fps: sharedLoop.currentFps,
        effectiveDetectFps: targetFps,
        idleMode,
      });
      return;
    }

    const landmarker = landmarkerEngine.getLandmarker();
    if (!landmarker) {
      return;
    }

    this.lastInferTime = now;
    const ts = Math.max(this.lastTimestamp + 1, Math.round(now));
    this.lastTimestamp = ts;

    try {
      const t0 = performance.now();
      const res = landmarker.detectForVideo(video, ts);
      const inferenceMs = Math.round(performance.now() - t0);
      this.lastInferenceMs = inferenceMs;

      const landmarks = (res.landmarks ?? []) as LandmarkPoint[][];
      const handednesses = (res.handednesses?.map((h) => h?.[0]?.categoryName ?? null) ?? []) as (
        | 'Left'
        | 'Right'
        | null
      )[];
      const confidence =
        res.handednesses?.[0]?.[0]?.score ?? (landmarks.length > 0 ? 0.85 : 0);

      if (landmarks.length > 0) {
        this.lastHandSeenTime = now;
        if (this.calibSession) {
          this.calibSession.addSample(this.calibPhase, landmarks[0]);
        }
      }

      const { primary, secondary } = this.classifier.process(
        landmarks,
        now,
        confidence,
        video.videoWidth,
        video.videoHeight,
        handednesses
      );

      const postIdle = now - this.lastHandSeenTime > 2000;
      trackerStatus.set({
        camera: true,
        hands: landmarks.length,
        inferenceMs,
      });

      store.updateHandsDirect(primary, secondary, {
        fps: sharedLoop.currentFps,
        inferenceMs: this.lastInferenceMs,
        effectiveDetectFps: targetFps,
        idleMode: postIdle,
        workerActive: true,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err || 'detectForVideo failed');
      trackerStatus.set({ error: `Detect: ${msg}` });
    }
  }
}

export const handTracker = new HandTracker();
