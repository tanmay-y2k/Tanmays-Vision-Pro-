interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

let sentinel: WakeLockSentinelLike | null = null;

export async function acquireWakeLock(): Promise<void> {
  try {
    window.AetherNative?.setWakeLock?.(true);
  } catch {
    // ignore
  }
  try {
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
    };
    if (nav.wakeLock) {
      sentinel = await nav.wakeLock.request('screen');
    }
  } catch {
    // fallback handled by native flag
  }
}

export async function releaseWakeLock(): Promise<void> {
  try {
    window.AetherNative?.setWakeLock?.(false);
  } catch {
    // ignore
  }
  try {
    if (sentinel) {
      await sentinel.release();
      sentinel = null;
    }
  } catch {
    sentinel = null;
  }
}
