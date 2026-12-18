import { store } from '../core/store';

function wrapAngle180(deg: number): number {
  let a = ((deg + 180) % 360 + 360) % 360 - 180;
  return a;
}

class GyroTracker {
  private running = false;
  private hasLiveSensor = false;

  private rawAlpha = 0;
  private rawBeta = 0;
  private rawGamma = 0;

  private zeroAlpha = 0;
  private zeroBeta = 0;
  private zeroGamma = 0;
  private initializedZero = false;

  private smoothYaw = 0;
  private smoothPitch = 0;
  private smoothRoll = 0;

  // Drag-to-pan fallback offset (in px)
  private dragOffsetX = 0;
  private dragOffsetY = 0;

  // DeviceMotion rate integration fallback
  private motionRateX = 0;
  private motionRateY = 0;

  start(): void {
    if (this.running || typeof window === 'undefined') return;
    this.running = true;
    window.addEventListener('deviceorientation', this.onOrientation, true);
    window.addEventListener('devicemotion', this.onMotion, true);
  }

  stop(): void {
    if (!this.running || typeof window === 'undefined') return;
    this.running = false;
    window.removeEventListener('deviceorientation', this.onOrientation, true);
    window.removeEventListener('devicemotion', this.onMotion, true);
  }

  recenter(): void {
    this.zeroAlpha = this.rawAlpha;
    this.zeroBeta = this.rawBeta;
    this.zeroGamma = this.rawGamma;
    this.initializedZero = true;
    this.smoothYaw = 0;
    this.smoothPitch = 0;
    this.smoothRoll = 0;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;
    store.updateHeadPoseDirect(0, 0, 0, 0, 0);
  }

  applyDragPan(dx: number, dy: number): void {
    const sens = store.getState().settings.gyroSensitivity;
    this.dragOffsetX = Math.max(-420, Math.min(420, this.dragOffsetX + dx * sens));
    this.dragOffsetY = Math.max(-280, Math.min(280, this.dragOffsetY + dy * sens));
    const totalX = this.smoothYaw * 8 * sens + this.dragOffsetX;
    const totalY = this.smoothPitch * 6 * sens + this.dragOffsetY;
    store.updateHeadPoseDirect(this.smoothYaw, this.smoothPitch, this.smoothRoll, totalX, totalY);
  }

  isSensorLive(): boolean {
    return this.hasLiveSensor;
  }

  private onMotion = (ev: DeviceMotionEvent): void => {
    const rr = ev.rotationRate;
    if (!rr) return;
    this.motionRateX = rr.beta ?? 0;
    this.motionRateY = rr.alpha ?? 0;
  };

  private onOrientation = (ev: DeviceOrientationEvent): void => {
    if (ev.alpha === null && ev.beta === null && ev.gamma === null) return;
    if (!this.hasLiveSensor) {
      this.hasLiveSensor = true;
      if (store.getState().sensorStatus !== 'granted') {
        store.setState({ sensorStatus: 'granted' });
      }
    }

    this.rawAlpha = ev.alpha ?? 0;
    this.rawBeta = ev.beta ?? 0;
    this.rawGamma = ev.gamma ?? 0;

    if (!this.initializedZero) {
      this.zeroAlpha = this.rawAlpha;
      this.zeroBeta = this.rawBeta;
      this.zeroGamma = this.rawGamma;
      this.initializedZero = true;
    }

    const dYaw = wrapAngle180(this.rawAlpha - this.zeroAlpha);
    const dPitch = wrapAngle180(this.rawBeta - this.zeroBeta);
    const dRoll = wrapAngle180(this.rawGamma - this.zeroGamma);

    // Low-pass filter + subtle motion rate damping
    const alpha = 0.16;
    this.smoothYaw = this.smoothYaw + alpha * (dYaw - this.smoothYaw) + this.motionRateY * 0.002;
    this.smoothPitch = this.smoothPitch + alpha * (dPitch - this.smoothPitch) + this.motionRateX * 0.002;
    this.smoothRoll = this.smoothRoll + alpha * (dRoll - this.smoothRoll);

    const sens = store.getState().settings.gyroSensitivity;
    const clampedYaw = Math.max(-45, Math.min(45, this.smoothYaw));
    const clampedPitch = Math.max(-35, Math.min(35, this.smoothPitch));

    const offsetX = clampedYaw * 8.5 * sens + this.dragOffsetX;
    const offsetY = clampedPitch * 6.5 * sens + this.dragOffsetY;

    store.updateHeadPoseDirect(
      Number(clampedYaw.toFixed(2)),
      Number(clampedPitch.toFixed(2)),
      Number(this.smoothRoll.toFixed(2)),
      offsetX,
      offsetY
    );
  };
}

export const gyroTracker = new GyroTracker();
