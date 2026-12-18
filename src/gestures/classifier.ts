import { GestureName, HandState, LandmarkPoint, store } from '../core/store';
import {
  CalibrationData,
  computeHandSize,
  computeNormalizedPinch,
  dist2D,
  loadCalibration,
} from './calibration';
import { gestureBus } from './events';
import { OneEuroFilter2D } from './filters';

function isFingerExtended(lm: LandmarkPoint[], tipIdx: number, pipIdx: number, mcpIdx: number): boolean {
  const wrist = lm[0];
  const dTip = dist2D(wrist, lm[tipIdx]);
  const dPip = dist2D(wrist, lm[pipIdx]);
  const dMcp = dist2D(wrist, lm[mcpIdx]);
  return dTip > dPip * 1.05 && dPip > dMcp * 0.95;
}

function isFingerCurled(lm: LandmarkPoint[], tipIdx: number, pipIdx: number): boolean {
  const wrist = lm[0];
  return dist2D(wrist, lm[tipIdx]) < dist2D(wrist, lm[pipIdx]) * 1.02;
}

export class GestureClassifier {
  private calib: CalibrationData = loadCalibration();
  private cursorFilter = new OneEuroFilter2D(1.5, 0.045, 1.0);

  // Hysteresis states
  private pinching = false;
  private dragging = false;
  private pinchStartPos = { x: 0.5, y: 0.5 };
  private lastDragPos = { x: 0.5, y: 0.5 };

  // Dwell state
  private dwellAnchor = { x: 0.5, y: 0.5 };
  private dwellStartMs = 0;
  private dwellFired = false;

  // Hold timers
  private openPalmStartMs = 0;
  private launcherToggledForPalm = false;
  private recenteredForPalm = false;

  private fistStartMs = 0;
  private closedWindowForFist = false;
  private exitedVrForFist = false;

  // Thumbs up cooldown
  private thumbsUpStartMs = 0;
  private thumbsUpFired = false;

  // Palm flip detection (track palm normal Z sign)
  private lastPalmSign = 0;
  private lastPalmFlipMs = 0;

  // Swipe detection
  private swipeHistory: { x: number; t: number }[] = [];
  private lastSwipeMs = 0;

  // Two-finger scroll
  private lastScrollY: number | null = null;

  // Two-hand zoom
  private twoHandPinching = false;
  private lastTwoHandDist = 0;

  reloadCalibration(): void {
    this.calib = loadCalibration();
  }

  reset(): void {
    this.cursorFilter.reset();
    this.pinching = false;
    this.dragging = false;
    this.dwellStartMs = 0;
    this.dwellFired = false;
    this.openPalmStartMs = 0;
    this.fistStartMs = 0;
    this.thumbsUpStartMs = 0;
    this.lastScrollY = null;
    this.twoHandPinching = false;
    this.swipeHistory = [];
  }

  process(
    handsLandmarks: LandmarkPoint[][],
    nowMs: number,
    confidence = 0.9
  ): { primary: HandState; secondary: HandState } {
    if (handsLandmarks.length === 0) {
      this.reset();
      return {
        primary: {
          present: false,
          landmarks: [],
          cursor: store.getState().hand.cursor,
          gesture: 'none',
          confidence: 0,
          pinchStrength: 0,
          dwellProgress: 0,
        },
        secondary: {
          present: false,
          landmarks: [],
          cursor: { x: 0.5, y: 0.5 },
          gesture: 'none',
          confidence: 0,
          pinchStrength: 0,
          dwellProgress: 0,
        },
      };
    }

    const lm = handsLandmarks[0];
    const sens = store.getState().settings.gestureSensitivity;

    // Mirror X for front camera so cursor follows user naturally
    const rawX = Math.max(0.02, Math.min(0.98, 1 - lm[8].x));
    const rawY = Math.max(0.02, Math.min(0.98, lm[8].y));
    const cursor = this.cursorFilter.filter(rawX, rawY, nowMs);

    const pinchRatio = computeNormalizedPinch(lm);
    const enterThresh = this.calib.pinchEnterRatio * sens;
    const exitThresh = this.calib.pinchExitRatio * sens;

    const pinchStrength = Math.max(
      0,
      Math.min(1, 1 - (pinchRatio - enterThresh * 0.6) / Math.max(0.15, exitThresh * 1.4))
    );

    // Hysteresis pinch state machine
    if (!this.pinching && pinchRatio <= enterThresh) {
      this.pinching = true;
      this.dragging = false;
      this.pinchStartPos = { ...cursor };
      this.lastDragPos = { ...cursor };
      this.dwellStartMs = 0;
    } else if (this.pinching && pinchRatio >= exitThresh) {
      if (this.dragging) {
        gestureBus.emit('dragEnd', { x: cursor.x, y: cursor.y });
      } else {
        const moved = Math.hypot(cursor.x - this.pinchStartPos.x, cursor.y - this.pinchStartPos.y);
        if (moved < 0.045) {
          gestureBus.emit('tap', { x: cursor.x, y: cursor.y });
        }
      }
      this.pinching = false;
      this.dragging = false;
    }

    if (this.pinching) {
      const movedFromStart = Math.hypot(
        cursor.x - this.pinchStartPos.x,
        cursor.y - this.pinchStartPos.y
      );
      if (!this.dragging && movedFromStart >= 0.032) {
        this.dragging = true;
        gestureBus.emit('dragStart', { x: this.pinchStartPos.x, y: this.pinchStartPos.y });
      }
      if (this.dragging) {
        const dx = cursor.x - this.lastDragPos.x;
        const dy = cursor.y - this.lastDragPos.y;
        this.lastDragPos = { ...cursor };
        if (Math.abs(dx) > 0.0005 || Math.abs(dy) > 0.0005) {
          gestureBus.emit('dragMove', { x: cursor.x, y: cursor.y, dx, dy });
        }
      }
    }

    // Finger posture analysis
    const indexUp = isFingerExtended(lm, 8, 6, 5);
    const middleUp = isFingerExtended(lm, 12, 10, 9);
    const ringUp = isFingerExtended(lm, 16, 14, 13);
    const pinkyUp = isFingerExtended(lm, 20, 18, 17);

    const indexCurled = isFingerCurled(lm, 8, 6);
    const middleCurled = isFingerCurled(lm, 12, 10);
    const ringCurled = isFingerCurled(lm, 16, 14);
    const pinkyCurled = isFingerCurled(lm, 20, 18);

    const thumbUp = lm[4].y < lm[3].y && lm[4].y < lm[5].y - computeHandSize(lm) * 0.18;

    const isOpenPalm = !this.pinching && indexUp && middleUp && ringUp && pinkyUp;
    const isFist = !this.pinching && indexCurled && middleCurled && ringCurled && pinkyCurled && !thumbUp;
    const isTwoFinger = !this.pinching && indexUp && middleUp && ringCurled && pinkyCurled;
    const isThumbsUp = !this.pinching && thumbUp && indexCurled && middleCurled && ringCurled && pinkyCurled;

    let detectedGesture: GestureName = 'point';

    // Secondary hand + Two-hand pinch zoom
    let secondaryState: HandState = {
      present: false,
      landmarks: [],
      cursor: { x: 0.5, y: 0.5 },
      gesture: 'none',
      confidence: 0,
      pinchStrength: 0,
      dwellProgress: 0,
    };

    if (handsLandmarks.length > 1) {
      const lm2 = handsLandmarks[1];
      const pinch2 = computeNormalizedPinch(lm2);
      const isPinch2 = pinch2 <= enterThresh * 1.15;
      const c2 = {
        x: Math.max(0.02, Math.min(0.98, 1 - lm2[8].x)),
        y: Math.max(0.02, Math.min(0.98, lm2[8].y)),
      };
      secondaryState = {
        present: true,
        landmarks: lm2,
        cursor: c2,
        gesture: isPinch2 ? 'pinch' : 'point',
        confidence,
        pinchStrength: isPinch2 ? 1 : 0.2,
        dwellProgress: 0,
      };

      if (this.pinching && isPinch2) {
        const distHands = Math.hypot(cursor.x - c2.x, cursor.y - c2.y);
        if (!this.twoHandPinching) {
          this.twoHandPinching = true;
          this.lastTwoHandDist = distHands;
        } else {
          const scaleDelta = distHands - this.lastTwoHandDist;
          this.lastTwoHandDist = distHands;
          if (Math.abs(scaleDelta) > 0.004) {
            gestureBus.emit('twoHandZoom', { scaleDelta, distance: distHands });
          }
        }
        detectedGesture = 'two_hand_zoom';
      } else {
        this.twoHandPinching = false;
      }
    } else {
      this.twoHandPinching = false;
    }

    if (detectedGesture !== 'two_hand_zoom') {
      if (this.dragging) {
        detectedGesture = 'drag';
      } else if (this.pinching) {
        detectedGesture = 'pinch';
      } else if (isFist) {
        detectedGesture = 'fist';
        if (this.fistStartMs === 0) {
          this.fistStartMs = nowMs;
          this.closedWindowForFist = false;
          this.exitedVrForFist = false;
        } else {
          const held = nowMs - this.fistStartMs;
          if (store.getState().vrMode) {
            if (held >= 1500 && !this.exitedVrForFist) {
              this.exitedVrForFist = true;
              gestureBus.emit('exitVr');
            }
          } else if (held >= 500 && !this.closedWindowForFist) {
            this.closedWindowForFist = true;
            gestureBus.emit('closeWindow');
          }
        }
      } else {
        this.fistStartMs = 0;

        if (isOpenPalm) {
          detectedGesture = 'open_palm';
          if (this.openPalmStartMs === 0) {
            this.openPalmStartMs = nowMs;
            this.launcherToggledForPalm = false;
            this.recenteredForPalm = false;
          } else {
            const held = nowMs - this.openPalmStartMs;
            if (held >= 800 && !this.launcherToggledForPalm) {
              this.launcherToggledForPalm = true;
              gestureBus.emit('toggleLauncher');
            }
            if (held >= 1800 && !this.recenteredForPalm) {
              this.recenteredForPalm = true;
              detectedGesture = 'long_palm';
              gestureBus.emit('recenter');
            }
          }

          // Palm flip detection via cross product sign of (5-0) x (17-0)
          const v1x = lm[5].x - lm[0].x;
          const v1y = lm[5].y - lm[0].y;
          const v2x = lm[17].x - lm[0].x;
          const v2y = lm[17].y - lm[0].y;
          const cross = v1x * v2y - v1y * v2x;
          const sign = cross > 0.008 ? 1 : cross < -0.008 ? -1 : 0;
          if (sign !== 0 && this.lastPalmSign !== 0 && sign !== this.lastPalmSign) {
            if (nowMs - this.lastPalmFlipMs > 1200) {
              this.lastPalmFlipMs = nowMs;
              detectedGesture = 'palm_flip';
              gestureBus.emit('togglePassthrough');
            }
          }
          if (sign !== 0) this.lastPalmSign = sign;

          // Swipe left/right detection
          const palmX = 1 - lm[9].x;
          this.swipeHistory.push({ x: palmX, t: nowMs });
          this.swipeHistory = this.swipeHistory.filter((p) => nowMs - p.t <= 320);
          if (this.swipeHistory.length >= 3 && nowMs - this.lastSwipeMs > 900) {
            const oldest = this.swipeHistory[0];
            const dx = palmX - oldest.x;
            if (Math.abs(dx) > 0.24) {
              this.lastSwipeMs = nowMs;
              this.swipeHistory = [];
              const dir = dx > 0 ? 'right' : 'left';
              detectedGesture = dir === 'left' ? 'swipe_left' : 'swipe_right';
              gestureBus.emit('swipeWorkspace', { direction: dir });
            }
          }
        } else {
          this.openPalmStartMs = 0;
          this.swipeHistory = [];

          if (isTwoFinger) {
            detectedGesture = 'two_finger_scroll';
            const midY = (lm[8].y + lm[12].y) * 0.5;
            if (this.lastScrollY !== null) {
              const dy = (midY - this.lastScrollY) * 1400;
              if (Math.abs(dy) > 2) {
                gestureBus.emit('scroll', { deltaY: dy, x: cursor.x, y: cursor.y });
              }
            }
            this.lastScrollY = midY;
          } else {
            this.lastScrollY = null;

            if (isThumbsUp) {
              detectedGesture = 'thumbs_up';
              if (this.thumbsUpStartMs === 0) {
                this.thumbsUpStartMs = nowMs;
                this.thumbsUpFired = false;
              } else if (nowMs - this.thumbsUpStartMs >= 350 && !this.thumbsUpFired) {
                this.thumbsUpFired = true;
                gestureBus.emit('confirm');
              }
            } else {
              this.thumbsUpStartMs = 0;
            }
          }
        }
      }
    }

    // Dwell click (1.2s stationary hover while pointing)
    let dwellProgress = 0;
    if (detectedGesture === 'point') {
      const distFromAnchor = Math.hypot(
        cursor.x - this.dwellAnchor.x,
        cursor.y - this.dwellAnchor.y
      );
      if (this.dwellStartMs === 0 || distFromAnchor > 0.028) {
        this.dwellAnchor = { ...cursor };
        this.dwellStartMs = nowMs;
        this.dwellFired = false;
      } else {
        const elapsed = nowMs - this.dwellStartMs;
        dwellProgress = Math.min(1, elapsed / 1200);
        if (elapsed >= 1200 && !this.dwellFired) {
          this.dwellFired = true;
          detectedGesture = 'dwell';
          gestureBus.emit('dwellClick', { x: cursor.x, y: cursor.y });
          this.dwellStartMs = nowMs + 500; // cooldown before next dwell
        }
      }
    } else {
      this.dwellStartMs = 0;
      dwellProgress = 0;
    }

    return {
      primary: {
        present: true,
        landmarks: lm,
        cursor,
        gesture: detectedGesture,
        confidence,
        pinchStrength,
        dwellProgress,
      },
      secondary: secondaryState,
    };
  }
}
