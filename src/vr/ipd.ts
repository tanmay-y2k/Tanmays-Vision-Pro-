export function ipdToParallaxFactor(ipdMm: number): number {
  return Math.max(0.5, Math.min(1.8, (ipdMm - 50) / 14));
}

export function fovToScale(fovDeg: number): number {
  // 90 deg = 1.0 baseline; wider FOV zooms out slightly
  return Math.max(0.65, Math.min(1.25, 90 / Math.max(60, fovDeg)));
}
