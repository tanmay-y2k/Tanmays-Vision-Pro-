import React, { useEffect } from 'react';
import { cameraManager } from './camera/camera';
import { PassthroughBackground } from './camera/passthrough';
import { useStore } from './core/store';
import { landmarkerEngine } from './gestures/landmarkerEngine';
import { handTracker } from './gestures/tracker';
import { LauncherDock } from './launcher/dock';
import { gyroTracker } from './sensors/gyro';
import { SpatialWorkspace } from './spatial/workspace';
import { DebugOverlay } from './ui/DebugOverlay';
import { HandSkeleton } from './ui/HandSkeleton';
import { TrackerStatusPanel } from './ui/TrackerStatusPanel';
import { HandCursorOverlay } from './ui/cursor';
import { PinchKeyboard } from './ui/keyboard';
import { ToastBanner } from './ui/toast';
import { FirstRunFlow } from './ui/tutorial';
import { VrModeOverlay } from './vr/vrMode';

export const App: React.FC = () => {
  const firstRunStep = useStore((s) => s.firstRunStep);

  useEffect(() => {
    window.AetherNative?.setImmersive?.(true);
    void landmarkerEngine.ensureLoaded();
  }, []);

  useEffect(() => {
    if (firstRunStep === 'complete') {
      gyroTracker.start();
      cameraManager.start().then((res) => {
        if (res === 'granted') {
          handTracker.start();
        }
      });
    }

    return () => {
      handTracker.stop();
      gyroTracker.stop();
    };
  }, [firstRunStep === 'complete']);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: '#000000',
        color: '#ffffff',
        overflow: 'hidden',
      }}
    >
      <PassthroughBackground />
      <SpatialWorkspace />
      <LauncherDock />
      <VrModeOverlay />
      <PinchKeyboard />
      <ToastBanner />
      <DebugOverlay />
      <FirstRunFlow />
      <HandSkeleton />
      <TrackerStatusPanel />
      <HandCursorOverlay />
    </div>
  );
};

export default App;
