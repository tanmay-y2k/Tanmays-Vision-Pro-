import { HeadPose } from '../core/store';

export interface DepthTransform {
  scale: number;
  parallaxX: number;
  parallaxY: number;
}

export function computeDepthTransform(
  z: number,
  headPose: HeadPose,
  eyeSign: -1 | 0 | 1 = 0,
  ipdMm = 64
): DepthTransform {
  // z in [-150, +150]: positive z feels closer (slightly larger), negative z feels further
  const clampedZ = Math.max(-180, Math.min(180, z));
  const scale = Math.max(0.74, Math.min(1.24, 1 + clampedZ * 0.0011));

  // Depth parallax factor: closer windows shift slightly less/more against head pose
  const depthFactor = 1 + clampedZ * 0.0022;
  const stereoShift = eyeSign === 0 ? 0 : eyeSign * ((ipdMm - 50) * 0.45 + clampedZ * 0.14);

  const parallaxX = headPose.offset.x * depthFactor + stereoShift;
  const parallaxY = headPose.offset.y * depthFactor;

  return { scale, parallaxX, parallaxY };
}
