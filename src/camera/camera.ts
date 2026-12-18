import { getTierProfile } from '../core/device';
import { store } from '../core/store';
import { trackerStatus } from '../gestures/trackerStatus';

export interface NativeBridge {
  hasCameraPermission?: () => boolean;
  requestCameraPermission?: () => void;
  setWakeLock?: (enabled: boolean) => void;
  setOrientation?: (mode: 'landscape' | 'portrait' | 'unspecified') => void;
  setImmersive?: (enabled: boolean) => void;
  openExternal?: (url: string) => void;
}

declare global {
  interface Window {
    AetherNative?: NativeBridge;
    __onAetherCameraPerm?: (granted: boolean) => void;
  }
}

class CameraManager {
  private stream: MediaStream | null = null;
  private videoEl: HTMLVideoElement | null = null;
  private listeners = new Set<(stream: MediaStream | null) => void>();
  private shouldBeRunning = false;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.pauseStream();
        } else if (this.shouldBeRunning) {
          void this.start();
        }
      });
    }
  }

  subscribe(cb: (stream: MediaStream | null) => void): () => void {
    this.listeners.add(cb);
    cb(this.stream);
    return () => this.listeners.delete(cb);
  }

  private notify() {
    this.listeners.forEach((cb) => cb(this.stream));
  }

  setVideoElement(el: HTMLVideoElement | null) {
    this.videoEl = el;
    if (el && this.stream) {
      el.srcObject = this.stream;
      el.play().catch(() => {});
    }
  }

  getVideoElement(): HTMLVideoElement | null {
    return this.videoEl;
  }

  getStream(): MediaStream | null {
    return this.stream;
  }

  private async ensureNativeCameraPermission(): Promise<boolean> {
    const bridge = window.AetherNative;
    if (!bridge?.hasCameraPermission || !bridge?.requestCameraPermission) {
      return true;
    }
    if (bridge.hasCameraPermission()) {
      return true;
    }
    return new Promise<boolean>((resolve) => {
      const timeout = window.setTimeout(() => {
        window.__onAetherCameraPerm = undefined;
        resolve(bridge.hasCameraPermission?.() ?? false);
      }, 15000);
      window.__onAetherCameraPerm = (granted: boolean) => {
        window.clearTimeout(timeout);
        window.__onAetherCameraPerm = undefined;
        resolve(granted);
      };
      bridge.requestCameraPermission!();
    });
  }

  async start(): Promise<'granted' | 'denied' | 'missing'> {
    this.shouldBeRunning = true;
    store.setState({ cameraStatus: 'requesting' });

    if (!navigator.mediaDevices?.getUserMedia) {
      store.setState({ cameraStatus: 'missing' });
      trackerStatus.set({ camera: false, error: 'getUserMedia unsupported' });
      return 'missing';
    }

    const nativeAllowed = await this.ensureNativeCameraPermission();
    if (!nativeAllowed) {
      store.setState({ cameraStatus: 'denied' });
      trackerStatus.set({ camera: false, error: 'Camera permission denied' });
      return 'denied';
    }

    const { qualityTier, lowPower, cameraFacing } = store.getState().settings;
    const profile = getTierProfile(qualityTier, lowPower);
    const width = Math.min(640, profile.cameraWidth);
    const height = Math.min(480, profile.cameraHeight);

    this.stopTracksOnly();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: cameraFacing },
          width: { ideal: width, max: 640 },
          height: { ideal: height, max: 480 },
          frameRate: { ideal: Math.min(30, profile.activeInferFps), max: 30 },
        },
      });
      this.stream = stream;
      if (this.videoEl) {
        this.videoEl.srcObject = stream;
        await this.videoEl.play().catch((playErr) => {
          trackerStatus.set({
            error: playErr instanceof Error ? playErr.message : 'Video play failed',
          });
        });
      }
      store.setState({ cameraStatus: 'granted' });
      trackerStatus.set({ camera: true, error: '' });
      this.notify();
      return 'granted';
    } catch (err) {
      const domErr = err as DOMException;
      const name = domErr?.name || '';
      const msg = domErr?.message || name || 'Camera error';
      trackerStatus.set({ camera: false, error: `Camera: ${msg}` });
      if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
        store.setState({ cameraStatus: 'missing' });
        return 'missing';
      }
      store.setState({ cameraStatus: 'denied' });
      return 'denied';
    }
  }

  private stopTracksOnly() {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.videoEl) {
      this.videoEl.srcObject = null;
    }
    trackerStatus.set({ camera: false, hands: 0 });
    this.notify();
  }

  pauseStream() {
    this.stopTracksOnly();
  }

  stop() {
    this.shouldBeRunning = false;
    this.stopTracksOnly();
  }

  captureSnapshot(): string | null {
    const v = this.videoEl;
    if (!v || v.readyState < 2 || v.videoWidth === 0) return null;
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    if (store.getState().settings.cameraFacing === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  }
}

export const cameraManager = new CameraManager();
