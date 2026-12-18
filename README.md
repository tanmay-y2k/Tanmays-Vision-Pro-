# Aether

A lightweight spatial-computing shell for Android phones (2–3 GB RAM), inspired by Apple Vision Pro. Built with React, TypeScript, Vite, CSS transforms, 2D Canvas, MediaPipe HandLandmarker (lite model in a Web Worker), 3-axis gyro head tracking, and Capacitor for Android.

## Features

- **Minimalist Spatial UI**: Pure black (`#000000`), crisp thin white borders, system fonts, and a single `#8fe3ff` cyan accent dedicated to the hand cursor.
- **On-Device Hand Tracking**: MediaPipe HandLandmarker running in a Web Worker with One Euro Filter smoothing, 10-second adaptive calibration, hysteresis gesture state machine, and 5 fps idle throttling when no hand is detected for 2 s.
- **Gesture Engine (with Touch/Mouse Fallbacks)**:
  - Point / Hover + 1.2 s Dwell Click (circular progress ring)
  - Pinch (Tap), Pinch-Hold + Move (Drag), Two-Hand Pinch (Zoom/Resize)
  - Open Palm 0.8 s (Toggle Dock), Long Palm 1.8 s (Recenter)
  - Fist 0.5 s (Close Focused Window), Long Fist 1.5 s (Exit VR)
  - Open-Palm Swipe Left/Right (Switch Window), Two-Finger Up/Down (Scroll)
  - Thumbs-Up (Confirm), Palm Flip (Toggle Passthrough Dimming)
- **3-Axis Gyro + Drag-to-Pan Fallback**: `DeviceOrientation` + `DeviceMotion` low-pass filtered head tracking with Recenter and live 3-axis telemetry in Settings.
- **VR Stereo Mode**: Fullscreen, landscape-locked, wake-locked side-by-side stereo view with IPD, vertical eye offsets, FOV, optional barrel distortion, dual passthrough, and dual cursors.
- **Lazy-Loaded Apps**: Browser (3 tabs + system browser fallback), Paint (pinch air-drawing), Video (file/URL + swipe-to-seek), Notes (with pinch keyboard), Games (Snake, Breakout, Flappy Hand with auto-pause on blur), Camera, Gallery, Clock + Battery widget, and Settings.
- **Bilingual UI**: Full English and Hindi (`हिन्दी`) support.

## Project Structure

```text
/src
  /core        store.ts, loop.ts, device.ts, storage.ts, i18n.ts
  /camera      camera.ts, passthrough.tsx
  /gestures    tracker.ts, tracker.worker.ts, filters.ts, classifier.ts, calibration.ts, events.ts
  /sensors     gyro.ts, permissions.ts
  /spatial     workspace.tsx, window.tsx, windowManager.ts, depth.ts
  /vr          vrMode.tsx, ipd.ts, wakeLock.ts, orientationLock.ts
  /launcher    dock.tsx, appRegistry.ts
  /apps        browser, paint, video, notes, games, camera, gallery, clock, settings
  /ui          cursor.tsx, button.tsx, keyboard.tsx, toast.tsx, tutorial.tsx, DebugOverlay.tsx
/android       Capacitor Android project (camera, sensors, wake lock, immersive mode, VR landscape lock)
/.github/workflows/build-apk.yml
```

## Local Build Steps

```bash
# 1. Install dependencies
npm ci

# 2. Run web dev server
npm run dev

# 3. Build production bundle (TypeScript + Vite)
npm run build

# 4. Sync Capacitor Android project & build Debug APK
npx cap sync android
cd android
./gradlew assembleDebug
# Output: android/app/build/outputs/apk/debug/app-debug.apk
```
