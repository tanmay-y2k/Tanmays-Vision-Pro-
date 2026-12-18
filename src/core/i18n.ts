export type Language = 'en' | 'hi';

export interface I18nStrings {
  appName: string;
  tagline: string;
  privacyNotice: string;
  getStarted: string;
  skipSetup: string;
  next: string;
  back: string;
  retry: string;
  done: string;
  cancel: string;
  close: string;
  minimize: string;
  maximize: string;
  openInBrowser: string;
  camPermTitle: string;
  camPermDesc: string;
  camPermGrant: string;
  camPermGranted: string;
  camPermDenied: string;
  camNotFound: string;
  continueTouchOnly: string;
  motionPermTitle: string;
  motionPermDesc: string;
  motionPermGrant: string;
  motionPermGranted: string;
  motionMissing: string;
  useDragFallback: string;
  calibTitle: string;
  calibDesc: string;
  calibOpenPrompt: string;
  calibPinchPrompt: string;
  calibHoldSteady: string;
  calibComplete: string;
  calibStart: string;
  calibSkip: string;
  tutTitle: string;
  tutDesc: string;
  tutPinch: string;
  tutDrag: string;
  tutPalm: string;
  tutFist: string;
  tutFinish: string;
  handNotDetected: string;
  dockToggle: string;
  vrMode: string;
  exitVr: string;
  recenter: string;
  apps: {
    browser: string;
    paint: string;
    video: string;
    notes: string;
    games: string;
    camera: string;
    gallery: string;
    clock: string;
    settings: string;
  };
  gestures: {
    none: string;
    point: string;
    pinch: string;
    drag: string;
    two_hand_zoom: string;
    open_palm: string;
    fist: string;
    swipe_left: string;
    swipe_right: string;
    swipe_down: string;
    two_finger_scroll: string;
    thumbs_up: string;
    palm_flip: string;
    long_palm: string;
    dwell: string;
  };
  settings: {
    language: string;
    cameraFacing: string;
    cameraBack: string;
    cameraFront: string;
    qualityTier: string;
    tierHigh: string;
    tierBalanced: string;
    tierLow: string;
    lowPowerMode: string;
    gestureSensitivity: string;
    gyroSensitivity: string;
    passthroughDim: string;
    gyroLive: string;
    recalibrate: string;
    replayTutorial: string;
    vrSection: string;
    ipd: string;
    leftEyeY: string;
    rightEyeY: string;
    fov: string;
    barrelDistortion: string;
    debugOverlay: string;
  };
  browser: {
    placeholder: string;
    go: string;
    newTab: string;
    blockedTitle: string;
    blockedDesc: string;
  };
  notes: {
    placeholder: string;
    newNote: string;
    keyboard: string;
  };
  paint: {
    eraser: string;
    undo: string;
    clear: string;
    save: string;
    savedToast: string;
  };
  video: {
    loadFile: string;
    urlPlaceholder: string;
    loadUrl: string;
    testSignal: string;
    swipeSeekHint: string;
  };
  games: {
    snake: string;
    breakout: string;
    flappy: string;
    paused: string;
    score: string;
    highScore: string;
    restart: string;
    flapHint: string;
  };
  cameraApp: {
    capture: string;
    savedToast: string;
    noStream: string;
  };
  gallery: {
    empty: string;
    importImage: string;
    deleteItem: string;
  };
  clock: {
    battery: string;
    charging: string;
    discharging: string;
    batteryUnsupported: string;
    stopwatch: string;
    start: string;
    pause: string;
    reset: string;
  };
}

const en: I18nStrings = {
  appName: 'Aether',
  tagline: 'Lightweight Spatial Computing Shell',
  privacyNotice: 'All camera and hand-tracking processing stays 100% on-device. No video ever leaves your phone.',
  getStarted: 'Begin Setup',
  skipSetup: 'Skip to Workspace',
  next: 'Continue',
  back: 'Back',
  retry: 'Retry',
  done: 'Done',
  cancel: 'Cancel',
  close: 'Close',
  minimize: 'Minimize',
  maximize: 'Maximize',
  openInBrowser: 'Open in system browser',
  camPermTitle: 'Front Camera Access',
  camPermDesc: 'Used on-device for hand gesture tracking and dimmed passthrough.',
  camPermGrant: 'Enable Camera',
  camPermGranted: 'Camera Ready',
  camPermDenied: 'Camera permission was denied. You can enable it in Android Settings or continue with touch/mouse.',
  camNotFound: 'No front camera detected on this device. Continuing in touch/mouse mode.',
  continueTouchOnly: 'Continue with Touch / Mouse',
  motionPermTitle: 'Motion & Gyro Sensors',
  motionPermDesc: 'Used to anchor spatial windows in space as you turn your phone.',
  motionPermGrant: 'Enable Motion Sensors',
  motionPermGranted: 'Sensors Active',
  motionMissing: 'Gyroscope unavailable. Drag anywhere on the black background to pan the workspace.',
  useDragFallback: 'Use Drag-to-Pan Mode',
  calibTitle: '10-Second Hand Calibration',
  calibDesc: 'Hold your hand 30–50 cm from the front camera so Aether can tune pinch thresholds to your hand.',
  calibOpenPrompt: 'Hold hand open & relaxed...',
  calibPinchPrompt: 'Pinch thumb & index finger together...',
  calibHoldSteady: 'Almost done, hold steady...',
  calibComplete: 'Calibration saved.',
  calibStart: 'Start 10s Calibration',
  calibSkip: 'Use Default Thresholds',
  tutTitle: 'Spatial Gesture Practice',
  tutDesc: 'Try each gesture below—or tap any card to practice with touch.',
  tutPinch: 'Pinch (Tap / Select)',
  tutDrag: 'Pinch & Move (Drag Window)',
  tutPalm: 'Open Palm 0.8s (Toggle Dock)',
  tutFist: 'Fist 0.5s (Close Focused)',
  tutFinish: 'Enter Aether',
  handNotDetected: 'Hand not detected — bring hand into view or use touch',
  dockToggle: 'Dock',
  vrMode: 'VR Stereo',
  exitVr: 'Exit VR',
  recenter: 'Recenter',
  apps: {
    browser: 'Browser',
    paint: 'Paint',
    video: 'Video',
    notes: 'Notes',
    games: 'Games',
    camera: 'Camera',
    gallery: 'Gallery',
    clock: 'Clock',
    settings: 'Settings',
  },
  gestures: {
    none: 'Idle',
    point: 'Point',
    pinch: 'Pinch',
    drag: 'Drag',
    two_hand_zoom: 'Two-Hand Zoom',
    open_palm: 'Open Palm',
    fist: 'Fist',
    swipe_left: 'Swipe Left',
    swipe_right: 'Swipe Right',
    swipe_down: 'Swipe Down',
    two_finger_scroll: '2-Finger Scroll',
    thumbs_up: 'Thumbs Up',
    palm_flip: 'Palm Flip',
    long_palm: 'Long Palm Recenter',
    dwell: 'Dwell Click',
  },
  settings: {
    language: 'Language',
    cameraFacing: 'Camera',
    cameraBack: 'Back (AR)',
    cameraFront: 'Front',
    qualityTier: 'Quality Tier',
    tierHigh: 'High',
    tierBalanced: 'Balanced',
    tierLow: 'Low-Power',
    lowPowerMode: 'Force Low-Power (15fps / 320x240)',
    gestureSensitivity: 'Gesture Sensitivity',
    gyroSensitivity: 'Gyro Sensitivity',
    passthroughDim: 'Passthrough Dimming',
    gyroLive: 'Live 3-Axis Orientation',
    recalibrate: 'Re-run 10s Calibration',
    replayTutorial: 'Open Gesture Tutorial',
    vrSection: 'VR Stereo Optics',
    ipd: 'IPD (mm)',
    leftEyeY: 'Left Eye Vertical Offset',
    rightEyeY: 'Right Eye Vertical Offset',
    fov: 'Field of View',
    barrelDistortion: 'Barrel Distortion (Experimental)',
    debugOverlay: 'Debug Telemetry HUD',
  },
  browser: {
    placeholder: 'Enter URL (e.g. wikipedia.org)',
    go: 'Go',
    newTab: '+ Tab',
    blockedTitle: 'Embedded frame blocked by site policy',
    blockedDesc: 'This website sets X-Frame-Options or CSP headers that prevent embedding.',
  },
  notes: {
    placeholder: 'Write spatial notes here...',
    newNote: '+ Note',
    keyboard: 'Pinch Keyboard',
  },
  paint: {
    eraser: 'Eraser',
    undo: 'Undo',
    clear: 'Clear',
    save: 'Save PNG',
    savedToast: 'Artwork saved to Gallery',
  },
  video: {
    loadFile: 'Local Video',
    urlPlaceholder: 'Paste MP4/WebM URL...',
    loadUrl: 'Load',
    testSignal: 'Test Loop',
    swipeSeekHint: 'Swipe left/right on video to seek',
  },
  games: {
    snake: 'Snake',
    breakout: 'Breakout',
    flappy: 'Flappy Hand',
    paused: 'Paused (focus window to resume)',
    score: 'Score',
    highScore: 'Best',
    restart: 'Restart',
    flapHint: 'Pinch or tap to flap',
  },
  cameraApp: {
    capture: 'Capture Snapshot',
    savedToast: 'Photo saved to Gallery',
    noStream: 'Camera stream is inactive. Enable camera in Settings or setup.',
  },
  gallery: {
    empty: 'No captures yet. Use Camera or Paint to create items.',
    importImage: 'Import Photo',
    deleteItem: 'Delete',
  },
  clock: {
    battery: 'Battery',
    charging: 'Charging',
    discharging: 'On Battery',
    batteryUnsupported: 'Battery telemetry unavailable',
    stopwatch: 'Stopwatch',
    start: 'Start',
    pause: 'Pause',
    reset: 'Reset',
  },
};

const hi: I18nStrings = {
  appName: 'एथर (Aether)',
  tagline: 'हल्का स्पैशियल कंप्यूटिंग शेल',
  privacyNotice: 'कैमरा और हैंड-ट्रैकिंग की सभी प्रोसेसिंग 100% आपके फ़ोन पर ही होती है। कोई वीडियो बाहर नहीं जाता।',
  getStarted: 'सेटअप शुरू करें',
  skipSetup: 'सीधे वर्कस्पेस में जाएं',
  next: 'आगे बढ़ें',
  back: 'पीछे',
  retry: 'पुनः प्रयास',
  done: 'पूर्ण',
  cancel: 'रद्द करें',
  close: 'बंद करें',
  minimize: 'छोटा करें',
  maximize: 'बड़ा करें',
  openInBrowser: 'सिस्टम ब्राउज़र में खोलें',
  camPermTitle: 'फ्रंट कैमरा अनुमति',
  camPermDesc: 'ऑन-डिवाइस हैंड जेस्चर ट्रैकिंग और डिम पासथ्रू के लिए उपयोग होता है।',
  camPermGrant: 'कैमरा चालू करें',
  camPermGranted: 'कैमरा तैयार है',
  camPermDenied: 'कैमरा अनुमति अस्वीकार की गई। Android सेटिंग्स से चालू करें या टच/माउस से जारी रखें।',
  camNotFound: 'फ्रंट कैमरा नहीं मिला। टच/माउस मोड में जारी है।',
  continueTouchOnly: 'टच / माउस से जारी रखें',
  motionPermTitle: 'मोशन और जाइरो सेंसर',
  motionPermDesc: 'फ़ोन घुमाने पर विंडो को स्पेस में स्थिर रखने के लिए उपयोग होता है।',
  motionPermGrant: 'सेंसर चालू करें',
  motionPermGranted: 'सेंसर सक्रिय हैं',
  motionMissing: 'जाइरोस्कोप उपलब्ध नहीं है। वर्कस्पेस घुमाने के लिए काले बैकग्राउंड पर ड्रैग करें।',
  useDragFallback: 'ड्रैग-टू-पैन मोड अपनाएं',
  calibTitle: '10-सेकंड हैंड कैलिब्रेशन',
  calibDesc: 'अपने हाथ को कैमरे से 30–50 सेमी दूर रखें ताकि पिंच थ्रेशोल्ड सेट हो सकें।',
  calibOpenPrompt: 'हाथ खुला और शांत रखें...',
  calibPinchPrompt: 'अंगूठा और तर्जनी उंगली मिलाएं (पिंच)...',
  calibHoldSteady: 'लगभग पूरा हुआ, स्थिर रखें...',
  calibComplete: 'कैलिब्रेशन सेव हो गया।',
  calibStart: '10s कैलिब्रेशन शुरू करें',
  calibSkip: 'डिफ़ॉल्ट सेटिंग उपयोग करें',
  tutTitle: 'जेस्चर अभ्यास',
  tutDesc: 'हर जेस्चर आज़माएं—या टच से अभ्यास करने के लिए कार्ड पर टैप करें।',
  tutPinch: 'पिंच (टैप / चुनें)',
  tutDrag: 'पिंच और मूव (विंडो खींचें)',
  tutPalm: 'खुली हथेली 0.8s (डॉक खोलें/बंद करें)',
  tutFist: 'मुट्ठी 0.5s (विंडो बंद करें)',
  tutFinish: 'एथर में प्रवेश करें',
  handNotDetected: 'हाथ नहीं दिख रहा — हाथ सामने लाएं या टच उपयोग करें',
  dockToggle: 'डॉक',
  vrMode: 'VR स्टीरियो',
  exitVr: 'VR बंद करें',
  recenter: 'रीसेंटर',
  apps: {
    browser: 'ब्राउज़र',
    paint: 'पेंट',
    video: 'वीडियो',
    notes: 'नोट्स',
    games: 'गेम्स',
    camera: 'कैमरा',
    gallery: 'गैलरी',
    clock: 'घड़ी',
    settings: 'सेटिंग्स',
  },
  gestures: {
    none: 'निष्क्रिय',
    point: 'पॉइंट',
    pinch: 'पिंच',
    drag: 'ड्रैग',
    two_hand_zoom: 'टू-हैंड ज़ूम',
    open_palm: 'खुली हथेली',
    fist: 'मुट्ठी',
    swipe_left: 'बाएं स्वाइप',
    swipe_right: 'दाएं स्वाइप',
    swipe_down: 'नीचे स्वाइप',
    two_finger_scroll: '2-फिंगर स्क्रॉल',
    thumbs_up: 'थम्स अप',
    palm_flip: 'पाम फ्लिप',
    long_palm: 'लॉन्ग पाम रीसेंटर',
    dwell: 'ड्वेल क्लिक',
  },
  settings: {
    language: 'भाषा (Language)',
    cameraFacing: 'कैमरा',
    cameraBack: 'पीछे (AR)',
    cameraFront: 'आगे',
    qualityTier: 'क्वालिटी टियर',
    tierHigh: 'हाई',
    tierBalanced: 'बैलेंस्ड',
    tierLow: 'लो-पावर',
    lowPowerMode: 'फोर्स लो-पावर (15fps / 320x240)',
    gestureSensitivity: 'जेस्चर संवेदनशीलता',
    gyroSensitivity: 'जाइरो संवेदनशीलता',
    passthroughDim: 'पासथ्रू डिमिंग',
    gyroLive: 'लाइव 3-एक्सिस ओरिएंटेशन',
    recalibrate: '10s कैलिब्रेशन फिर से करें',
    replayTutorial: 'जेस्चर ट्यूटोरियल खोलें',
    vrSection: 'VR स्टीरियो ऑप्टिक्स',
    ipd: 'IPD (मिमी)',
    leftEyeY: 'बाईं आंख वर्टिकल ऑफसेट',
    rightEyeY: 'दाईं आंख वर्टिकल ऑफसेट',
    fov: 'फील्ड ऑफ व्यू (FOV)',
    barrelDistortion: 'बैरल डिस्टॉर्शन (प्रयोगात्मक)',
    debugOverlay: 'डीबग टेलीमेट्री HUD',
  },
  browser: {
    placeholder: 'URL दर्ज करें (जैसे wikipedia.org)',
    go: 'खोलें',
    newTab: '+ टैब',
    blockedTitle: 'साइट नीति द्वारा फ्रेम अवरुद्ध',
    blockedDesc: 'यह वेबसाइट X-Frame-Options या CSP के कारण एम्बेड नहीं हो सकती।',
  },
  notes: {
    placeholder: 'यहाँ अपने नोट्स लिखें...',
    newNote: '+ नया नोट',
    keyboard: 'पिंच कीबोर्ड',
  },
  paint: {
    eraser: 'इरेज़र',
    undo: 'पूर्ववत',
    clear: 'साफ़ करें',
    save: 'PNG सेव करें',
    savedToast: 'चित्र गैलरी में सेव हुआ',
  },
  video: {
    loadFile: 'लोकल वीडियो',
    urlPlaceholder: 'MP4/WebM URL डालें...',
    loadUrl: 'लोड करें',
    testSignal: 'टेस्ट लूप',
    swipeSeekHint: 'सीक करने के लिए वीडियो पर बाएं/दाएं स्वाइप करें',
  },
  games: {
    snake: 'स्नेक',
    breakout: 'ब्रेकआउट',
    flappy: 'फ्लैपी हैंड',
    paused: 'रुका हुआ (जारी रखने के लिए विंडो चुनें)',
    score: 'स्कोर',
    highScore: 'सर्वश्रेष्ठ',
    restart: 'फिर से शुरू',
    flapHint: 'उड़ने के लिए पिंच या टैप करें',
  },
  cameraApp: {
    capture: 'फ़ोटो खींचें',
    savedToast: 'फ़ोटो गैलरी में सेव हुई',
    noStream: 'कैमरा सक्रिय नहीं है। सेटिंग्स से कैमरा चालू करें।',
  },
  gallery: {
    empty: 'अभी कोई आइटम नहीं। कैमरा या पेंट से बनाएं।',
    importImage: 'फ़ोटो जोड़ें',
    deleteItem: 'हटाएं',
  },
  clock: {
    battery: 'बैटरी',
    charging: 'चार्ज हो रहा है',
    discharging: 'बैटरी पर',
    batteryUnsupported: 'बैटरी जानकारी उपलब्ध नहीं',
    stopwatch: 'स्टॉपवॉच',
    start: 'शुरू',
    pause: 'रोकें',
    reset: 'रीसेट',
  },
};

const DICT: Record<Language, I18nStrings> = { en, hi };

export function getStrings(lang: Language): I18nStrings {
  return DICT[lang] ?? en;
}
