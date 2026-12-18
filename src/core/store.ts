import { useEffect, useState } from 'react';
import { detectDeviceCapabilities, QualityTier } from './device';
import { Language } from './i18n';
import { storage } from './storage';

export type AppId =
  | 'browser'
  | 'paint'
  | 'video'
  | 'notes'
  | 'games'
  | 'camera'
  | 'gallery'
  | 'clock'
  | 'settings';

export type GestureName =
  | 'none'
  | 'point'
  | 'pinch'
  | 'drag'
  | 'two_hand_zoom'
  | 'open_palm'
  | 'fist'
  | 'swipe_left'
  | 'swipe_right'
  | 'swipe_down'
  | 'two_finger_scroll'
  | 'thumbs_up'
  | 'palm_flip'
  | 'long_palm'
  | 'dwell';

export interface SpatialWindow {
  id: string;
  appId: AppId;
  x: number; // world-space offset from center (px)
  y: number;
  z: number; // -150..+150 depth
  w: number;
  h: number;
  minimized: boolean;
  maximized: boolean;
  focused: boolean;
  zIndex: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface LandmarkPoint {
  x: number;
  y: number;
  z: number;
}

export interface HandState {
  present: boolean;
  landmarks: LandmarkPoint[];
  cursor: Point2D; // normalized 0..1 screen coords
  gesture: GestureName;
  confidence: number;
  pinchStrength: number; // 0..1
  dwellProgress: number; // 0..1
  fistProgress: number; // 0..1 confirmation ring for 0.5s fist close
  handSize: number; // normalized wrist-to-middle-MCP scale for push/pull
  handedness: 'Left' | 'Right' | null;
}

export interface LiveWindowOverride {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  resizing?: boolean;
}

export interface HeadPose {
  yaw: number;
  pitch: number;
  roll: number;
  offset: Point2D;
}

export interface AetherSettings {
  qualityTier: QualityTier;
  cameraFacing: 'environment' | 'user';
  gestureSensitivity: number; // 0.5..1.8
  gyroSensitivity: number; // 0.2..2.5
  ipd: number; // 54..74 mm
  vrVerticalOffsetLeft: number; // -30..30 px
  vrVerticalOffsetRight: number; // -30..30 px
  vrFov: number; // 70..110 deg
  barrelDistortion: boolean;
  passthroughDim: number; // 0.0..0.95
  language: Language;
  lowPower: boolean;
  debug: boolean;
}

export type FirstRunStep = 'welcome' | 'camera' | 'motion' | 'calibration' | 'tutorial' | 'complete';

export type PermissionStatus = 'idle' | 'requesting' | 'granted' | 'denied' | 'missing';

export interface TrackingStats {
  fps: number;
  inferenceMs: number;
  effectiveDetectFps: number;
  idleMode: boolean;
  workerActive: boolean;
}

export interface KeyboardTarget {
  id: string;
  value: string;
  onChange: (next: string) => void;
  onSubmit?: () => void;
}

export interface AetherState {
  windows: SpatialWindow[];
  focusedWindowId: string | null;
  hand: HandState;
  secondHand: HandState;
  headPose: HeadPose;
  settings: AetherSettings;
  launcherOpen: boolean;
  vrMode: boolean;
  firstRunStep: FirstRunStep;
  cameraStatus: PermissionStatus;
  sensorStatus: PermissionStatus;
  trackingStats: TrackingStats;
  toastMessage: string | null;
  keyboardTarget: KeyboardTarget | null;
}

const caps = detectDeviceCapabilities();

const DEFAULT_SETTINGS: AetherSettings = {
  qualityTier: caps.recommendedTier,
  cameraFacing: 'environment',
  gestureSensitivity: 1.0,
  gyroSensitivity: 1.0,
  ipd: 64,
  vrVerticalOffsetLeft: 0,
  vrVerticalOffsetRight: 0,
  vrFov: 90,
  barrelDistortion: false,
  passthroughDim: 0.72,
  language: 'en',
  lowPower: caps.recommendedTier === 'low-power',
  debug: false,
};

const EMPTY_HAND = (): HandState => ({
  present: false,
  landmarks: [],
  cursor: { x: 0.5, y: 0.5 },
  gesture: 'none',
  confidence: 0,
  pinchStrength: 0,
  dwellProgress: 0,
  fistProgress: 0,
  handSize: 0.15,
  handedness: null,
});

const savedSettings = storage.get<Partial<AetherSettings>>('settings', {});
const savedWindows = storage.get<SpatialWindow[]>('layout', []);
const savedFirstRunDone = storage.get<boolean>('first_run_done', false);

const initialWindows: SpatialWindow[] =
  savedWindows.length > 0
    ? savedWindows
    : [
        {
          id: 'win_clock_init',
          appId: 'clock',
          x: -90,
          y: -40,
          z: 20,
          w: 300,
          h: 250,
          minimized: false,
          maximized: false,
          focused: true,
          zIndex: 1,
        },
      ];

class AetherStore {
  private state: AetherState = {
    windows: initialWindows,
    focusedWindowId: initialWindows.find((w) => w.focused)?.id ?? initialWindows[0]?.id ?? null,
    hand: EMPTY_HAND(),
    secondHand: EMPTY_HAND(),
    headPose: { yaw: 0, pitch: 0, roll: 0, offset: { x: 0, y: 0 } },
    settings: { ...DEFAULT_SETTINGS, ...savedSettings },
    launcherOpen: true,
    vrMode: false,
    firstRunStep: savedFirstRunDone ? 'complete' : 'welcome',
    cameraStatus: 'idle',
    sensorStatus: caps.hasOrientationApi ? 'idle' : 'missing',
    trackingStats: {
      fps: 60,
      inferenceMs: 0,
      effectiveDetectFps: 15,
      idleMode: false,
      workerActive: false,
    },
    toastMessage: null,
    keyboardTarget: null,
  };

  private listeners = new Set<() => void>();
  private frameListeners = new Set<(state: AetherState) => void>();
  private toastTimer: number | null = null;
  public hoveredWindowId: string | null = null;
  public liveWindowOverrides = new Map<string, LiveWindowOverride>();

  getState(): AetherState {
    return this.state;
  }

  setHoveredWindowDirect(id: string | null): void {
    if (this.hoveredWindowId !== id) {
      this.hoveredWindowId = id;
      this.notifyFrame();
    }
  }

  setLiveWindowOverride(id: string, override: LiveWindowOverride | null): void {
    if (override) {
      this.liveWindowOverrides.set(id, override);
    } else {
      this.liveWindowOverrides.delete(id);
    }
    this.notifyFrame();
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** High-frequency frame subscription (does NOT trigger React re-renders) */
  subscribeFrame(listener: (state: AetherState) => void): () => void {
    this.frameListeners.add(listener);
    return () => this.frameListeners.delete(listener);
  }

  notifyFrame(): void {
    this.frameListeners.forEach((cb) => cb(this.state));
  }

  private emit(): void {
    this.listeners.forEach((l) => l());
  }

  setState(updater: Partial<AetherState> | ((prev: AetherState) => AetherState)): void {
    this.state = typeof updater === 'function' ? updater(this.state) : { ...this.state, ...updater };
    this.emit();
  }

  updateSettings(patch: Partial<AetherSettings>): void {
    const nextSettings = { ...this.state.settings, ...patch };
    storage.set('settings', nextSettings);
    this.state = { ...this.state, settings: nextSettings };
    this.emit();
  }

  saveLayout(): void {
    storage.set('layout', this.state.windows);
  }

  /** Update hand pose in-place and notify direct DOM transform subscribers without React re-render */
  updateHandsDirect(hand: HandState, secondHand: HandState, stats?: Partial<TrackingStats>): void {
    this.state.hand = hand;
    this.state.secondHand = secondHand;
    if (stats) {
      Object.assign(this.state.trackingStats, stats);
    }
    this.notifyFrame();
  }

  /** Update headPose in-place and notify direct DOM transform subscribers without React re-render */
  updateHeadPoseDirect(yaw: number, pitch: number, roll: number, offsetX: number, offsetY: number): void {
    this.state.headPose.yaw = yaw;
    this.state.headPose.pitch = pitch;
    this.state.headPose.roll = roll;
    this.state.headPose.offset.x = offsetX;
    this.state.headPose.offset.y = offsetY;
    this.notifyFrame();
  }

  showToast(msg: string, durationMs = 2200): void {
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.state = { ...this.state, toastMessage: msg };
    this.emit();
    this.toastTimer = window.setTimeout(() => {
      this.state = { ...this.state, toastMessage: null };
      this.emit();
    }, durationMs);
  }

  setFirstRunStep(step: FirstRunStep): void {
    if (step === 'complete') {
      storage.set('first_run_done', true);
    }
    this.state = { ...this.state, firstRunStep: step };
    this.emit();
  }
}

export const store = new AetherStore();

export function useStore<T>(selector: (s: AetherState) => T): T {
  const [slice, setSlice] = useState<T>(() => selector(store.getState()));

  useEffect(() => {
    let prev = selector(store.getState());
    setSlice(prev);
    return store.subscribe(() => {
      const next = selector(store.getState());
      if (!Object.is(prev, next)) {
        prev = next;
        setSlice(next);
      }
    });
  }, []);

  return slice;
}
