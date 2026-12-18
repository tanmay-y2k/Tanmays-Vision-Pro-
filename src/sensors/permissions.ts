import { store } from '../core/store';

interface DeviceOrientationEventIOS extends DeviceOrientationEvent {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

interface DeviceMotionEventIOS extends DeviceMotionEvent {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export async function requestMotionPermissions(): Promise<'granted' | 'denied' | 'missing'> {
  if (typeof window === 'undefined') return 'missing';

  const hasOrientation = 'DeviceOrientationEvent' in window;
  const hasMotion = 'DeviceMotionEvent' in window;
  if (!hasOrientation && !hasMotion) {
    store.setState({ sensorStatus: 'missing' });
    return 'missing';
  }

  store.setState({ sensorStatus: 'requesting' });

  try {
    const DOE = window.DeviceOrientationEvent as unknown as DeviceOrientationEventIOS | undefined;
    if (DOE && typeof DOE.requestPermission === 'function') {
      const res = await DOE.requestPermission();
      if (res !== 'granted') {
        store.setState({ sensorStatus: 'denied' });
        return 'denied';
      }
    }
    const DME = window.DeviceMotionEvent as unknown as DeviceMotionEventIOS | undefined;
    if (DME && typeof DME.requestPermission === 'function') {
      const res = await DME.requestPermission();
      if (res !== 'granted') {
        store.setState({ sensorStatus: 'denied' });
        return 'denied';
      }
    }

    // Probe briefly for live orientation data on Android/WebView
    const probe = await new Promise<boolean>((resolve) => {
      let received = false;
      const timer = window.setTimeout(() => {
        window.removeEventListener('deviceorientation', onOrient);
        resolve(received);
      }, 650);
      const onOrient = (ev: DeviceOrientationEvent) => {
        if (ev.alpha !== null || ev.beta !== null || ev.gamma !== null) {
          received = true;
          window.clearTimeout(timer);
          window.removeEventListener('deviceorientation', onOrient);
          resolve(true);
        }
      };
      window.addEventListener('deviceorientation', onOrient);
    });

    const status = probe ? 'granted' : 'missing';
    store.setState({ sensorStatus: status });
    return status;
  } catch {
    store.setState({ sensorStatus: 'denied' });
    return 'denied';
  }
}
