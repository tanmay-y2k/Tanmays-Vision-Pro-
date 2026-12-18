import { LandmarkPoint } from '../core/store';
import { storage } from '../core/storage';

export interface CalibrationData {
  pinchEnterRatio: number; // normalized pinch distance to enter pinch
  pinchExitRatio: number;  // hysteresis exit threshold (> enter)
  openMinRatio: number;
  jitterBaseline: number;
  calibratedAt: number;
}

export const DEFAULT_CALIBRATION: CalibrationData = {
  pinchEnterRatio: 0.34,
  pinchExitRatio: 0.46,
  openMinRatio: 0.85,
  jitterBaseline: 0.008,
  calibratedAt: 0,
};

export function loadCalibration(): CalibrationData {
  return storage.get<CalibrationData>('calibration', DEFAULT_CALIBRATION);
}

export function saveCalibration(data: CalibrationData): void {
  storage.set('calibration', data);
}

export function dist2D(a: LandmarkPoint, b: LandmarkPoint): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function computeHandSize(lm: LandmarkPoint[]): number {
  if (lm.length < 10) return 0.15;
  // Wrist (0) to Middle Finger MCP (9)
  return Math.max(0.04, dist2D(lm[0], lm[9]));
}

export function computeNormalizedPinch(lm: LandmarkPoint[]): number {
  if (lm.length < 10) return 1.5;
  const handSize = computeHandSize(lm);
  // Thumb tip (4) to Index tip (8)
  return dist2D(lm[4], lm[8]) / handSize;
}

export class CalibrationSession {
  private openRatios: number[] = [];
  private pinchRatios: number[] = [];
  private indexPositions: { x: number; y: number }[] = [];

  reset(): void {
    this.openRatios = [];
    this.pinchRatios = [];
    this.indexPositions = [];
  }

  addSample(phase: 'open' | 'pinch' | 'steady', lm: LandmarkPoint[]): void {
    if (lm.length < 21) return;
    const ratio = computeNormalizedPinch(lm);
    if (phase === 'open') {
      this.openRatios.push(ratio);
    } else if (phase === 'pinch') {
      this.pinchRatios.push(ratio);
    } else {
      this.indexPositions.push({ x: lm[8].x, y: lm[8].y });
    }
  }

  finalize(): CalibrationData {
    const avgOpen =
      this.openRatios.length > 0
        ? this.openRatios.reduce((a, b) => a + b, 0) / this.openRatios.length
        : 0.95;
    const avgPinch =
      this.pinchRatios.length > 0
        ? this.pinchRatios.reduce((a, b) => a + b, 0) / this.pinchRatios.length
        : 0.22;

    let jitter = 0.008;
    if (this.indexPositions.length > 3) {
      let sum = 0;
      for (let i = 1; i < this.indexPositions.length; i++) {
        sum += Math.hypot(
          this.indexPositions[i].x - this.indexPositions[i - 1].x,
          this.indexPositions[i].y - this.indexPositions[i - 1].y
        );
      }
      jitter = Math.min(0.03, Math.max(0.003, sum / (this.indexPositions.length - 1)));
    }

    const clampedPinch = Math.min(0.45, Math.max(0.14, avgPinch));
    const clampedOpen = Math.max(clampedPinch + 0.3, Math.min(1.4, avgOpen));

    const enter = clampedPinch + (clampedOpen - clampedPinch) * 0.28;
    const exit = enter + Math.max(0.09, (clampedOpen - clampedPinch) * 0.18);

    const result: CalibrationData = {
      pinchEnterRatio: Number(enter.toFixed(3)),
      pinchExitRatio: Number(exit.toFixed(3)),
      openMinRatio: Number(clampedOpen.toFixed(3)),
      jitterBaseline: Number(jitter.toFixed(4)),
      calibratedAt: Date.now(),
    };
    saveCalibration(result);
    return result;
  }
}
