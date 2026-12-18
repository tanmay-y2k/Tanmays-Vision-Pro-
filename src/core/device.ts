export type QualityTier = 'high' | 'balanced' | 'low-power';

export interface DeviceCapabilities {
  cores: number;
  memoryGb: number;
  hasCameraApi: boolean;
  hasOrientationApi: boolean;
  hasMotionApi: boolean;
  hasOffscreenCanvas: boolean;
  recommendedTier: QualityTier;
}

export function detectDeviceCapabilities(): DeviceCapabilities {
  const cores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency
    ? navigator.hardwareConcurrency
    : 4;
  const mem = typeof navigator !== 'undefined' && 'deviceMemory' in navigator
    ? Number((navigator as Navigator & { deviceMemory?: number }).deviceMemory || 3)
    : 3;

  const hasCameraApi = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
  const hasOrientationApi = typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;
  const hasMotionApi = typeof window !== 'undefined' && 'DeviceMotionEvent' in window;
  const hasOffscreenCanvas = typeof OffscreenCanvas !== 'undefined';

  let recommendedTier: QualityTier = 'balanced';
  if (mem <= 2.5 || cores <= 4) {
    recommendedTier = 'low-power';
  } else if (mem >= 6 && cores >= 8) {
    recommendedTier = 'high';
  }

  return {
    cores,
    memoryGb: mem,
    hasCameraApi,
    hasOrientationApi,
    hasMotionApi,
    hasOffscreenCanvas,
    recommendedTier,
  };
}

export interface TierProfile {
  cameraWidth: number;
  cameraHeight: number;
  activeInferFps: number;
  idleInferFps: number;
  allowBlur: boolean;
  simpleAnimations: boolean;
}

export function getTierProfile(tier: QualityTier, forceLowPower: boolean): TierProfile {
  const effective: QualityTier = forceLowPower ? 'low-power' : tier;
  switch (effective) {
    case 'high':
      return {
        cameraWidth: 640,
        cameraHeight: 480,
        activeInferFps: 30,
        idleInferFps: 5,
        allowBlur: false, // pure black minimalist shell; keep compositor ultra-fast
        simpleAnimations: false,
      };
    case 'balanced':
      return {
        cameraWidth: 480,
        cameraHeight: 360,
        activeInferFps: 20,
        idleInferFps: 5,
        allowBlur: false,
        simpleAnimations: false,
      };
    case 'low-power':
    default:
      return {
        cameraWidth: 320,
        cameraHeight: 240,
        activeInferFps: 15,
        idleInferFps: 5,
        allowBlur: false,
        simpleAnimations: true,
      };
  }
}
