export async function lockLandscape(): Promise<void> {
  try {
    window.AetherNative?.setImmersive?.(true);
    window.AetherNative?.setOrientation?.('landscape');
  } catch {
    // ignore
  }
  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (orientation: 'landscape') => Promise<void>;
    };
    if (orientation?.lock) {
      await orientation.lock('landscape');
    }
  } catch {
    // Android WebView handles via AetherNative
  }
}

export function unlockOrientation(): void {
  try {
    window.AetherNative?.setOrientation?.('unspecified');
  } catch {
    // ignore
  }
  try {
    screen.orientation?.unlock?.();
  } catch {
    // ignore
  }
}
