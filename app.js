const videoEl = document.getElementById("video");
const canvasEl = document.getElementById("canvas");
const canvasCtx = canvasEl.getContext("2d");
const labelEl = document.getElementById("label");
const confEl = document.getElementById("confidence");
const toggleSpeechBtn = document.getElementById("toggleSpeech");
const toggleCameraBtn = document.getElementById("toggleCamera");

let autoSpeech = true;
let lastSpoken = "";
let lastSpokenTime = 0;

let currentStream = null;
let cameraRunning = false;
let cameraInstance = null;

// ----- Text to Speech -----
function speak(text) {
  if (!autoSpeech) return;
  const now = Date.now();
  if (text === lastSpoken && now - lastSpokenTime < 2000) return;

  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = 1;
  utter.pitch = 1;
  window.speechSynthesis.speak(utter);
  lastSpoken = text;
  lastSpokenTime = now;
}

toggleSpeechBtn.addEventListener("click", () => {
  autoSpeech = !autoSpeech;
  toggleSpeechBtn.textContent = `Speech: ${autoSpeech ? "ON" : "OFF"}`;
  toggleSpeechBtn.classList.toggle("off", !autoSpeech);
});

// ----- MediaPipe Hands -----
const hands = new Hands({
  locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
});

hands.setOptions({
  maxNumHands: 1,
  modelComplexity: 1,
  minDetectionConfidence: 0.6,
  minTrackingConfidence: 0.6,
});

hands.onResults(onResults);

// ----- Camera control -----
async function startCamera() {
  if (cameraRunning) return;
  try {
    currentStream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480 },
      audio: false,
    });
    videoEl.srcObject = currentStream;
    await videoEl.play();

    canvasEl.width = videoEl.videoWidth;
    canvasEl.height = videoEl.videoHeight;

    cameraInstance = new Camera(videoEl, {
      onFrame: async () => {
        if (cameraRunning) {
          await hands.send({ image: videoEl });
        }
      },
      width: 640,
      height: 480,
    });
    cameraInstance.start();
    cameraRunning = true;
    toggleCameraBtn.textContent = "Stop Camera";
  } catch (err) {
    console.error("Could not start camera:", err);
    alert("Camera permission is required to use this app.");
  }
}

function stopCamera() {
  if (!cameraRunning) return;

  if (cameraInstance) {
    cameraInstance.stop();
  }
  if (currentStream) {
    currentStream.getTracks().forEach((track) => track.stop());
  }
  videoEl.srcObject = null;
  cameraRunning = false;
  toggleCameraBtn.textContent = "Start Camera";

  // Clear canvas + status
  canvasCtx.clearRect(0, 0, canvasEl.width, canvasEl.height);
  labelEl.textContent = "Camera off";
  confEl.textContent = "0.00";
}

toggleCameraBtn.addEventListener("click", () => {
  if (cameraRunning) {
    stopCamera();
  } else {
    startCamera();
  }
});

// ----- Heuristic Sign Classifier -----
// ----- Heuristic Sign Classifier -----
function classifySign(landmarks) {
  if (!landmarks || landmarks.length === 0) {
    return { label: "No hand", confidence: 0 };
  }

  const wrist = landmarks[0];
  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  const middleTip = landmarks[12];
  const ringTip = landmarks[16];
  const pinkyTip = landmarks[20];

  const indexMcp = landmarks[5];
  const middleMcp = landmarks[9];
  const ringMcp = landmarks[13];
  const pinkyMcp = landmarks[17];
  const thumbMcp = landmarks[2];

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  const indexExtended = dist(wrist, indexTip) - dist(wrist, indexMcp);
  const middleExtended = dist(wrist, middleTip) - dist(wrist, middleMcp);
  const ringExtended = dist(wrist, ringTip) - dist(wrist, ringMcp);
  const pinkyExtended = dist(wrist, pinkyTip) - dist(wrist, pinkyMcp);

  const thumbToIndex = dist(thumbTip, indexTip);
  const palmSpread =
    dist(wrist, indexTip) +
    dist(wrist, middleTip) +
    dist(wrist, ringTip) +
    dist(wrist, pinkyTip);

  const extendedThresh = 0.02;
  const curledThresh = 0.01;
  const openPalmThresh = 0.4;

  const isIndexUp =
    indexExtended > extendedThresh &&
    middleExtended < extendedThresh &&
    ringExtended < extendedThresh &&
    pinkyExtended < extendedThresh;

  const nonThumbExtended = [
    indexExtended > extendedThresh,
    middleExtended > extendedThresh,
    ringExtended > extendedThresh,
    pinkyExtended > extendedThresh,
  ];
  const fingersExtendedCount = nonThumbExtended.filter(Boolean).length;

  const thumbIsExtended = dist(thumbTip, thumbMcp) > 0.1;
  const allFourFingersOpen = nonThumbExtended.every(Boolean);

  // HELP: THUMBS UP
  // thumb higher (smaller y) than finger bases, other fingers mostly curled
  const isThumbsUp =
    thumbTip.y < indexMcp.y &&
    thumbTip.y < middleMcp.y &&
    thumbTip.y < ringMcp.y &&
    thumbTip.y < pinkyMcp.y &&
    fingersExtendedCount <= 1 &&
    thumbIsExtended;

  // NO: THUMBS DOWN
  const isThumbsDown =
    thumbTip.y > indexMcp.y &&
    thumbTip.y > middleMcp.y &&
    thumbTip.y > ringMcp.y &&
    thumbTip.y > pinkyMcp.y &&
    fingersExtendedCount <= 1 &&
    thumbIsExtended;

  // YES: 3 fingers open (thumb closed)
  const isYesThreeFingers = fingersExtendedCount === 3 && !thumbIsExtended;

  // CALL: 4 fingers open (thumb closed)
  const isCallFourFingers = allFourFingersOpen && !thumbIsExtended;

  // STOP: 5 fingers open (thumb open)
  // Guard against OK sign by ensuring thumb-index are not pinched
  const isStopFiveFingers = allFourFingersOpen && thumbIsExtended && thumbToIndex > 0.09;

  // OK: thumb + index touching, other three extended
  const isOkSign = thumbToIndex < 0.05 && fingersExtendedCount >= 3;

  // PEACE: index + middle extended, ring + pinky curled
  const isPeace =
    indexExtended > extendedThresh &&
    middleExtended > extendedThresh &&
    ringExtended < curledThresh &&
    pinkyExtended < curledThresh;

  let label = "Unknown";
  let confidence = 0.5;

  // Order matters: detect more specific gestures first
  if (isThumbsUp) {
    label = "HELP";
    confidence = 0.9;
  } else if (isThumbsDown) {
    label = "NO";
    confidence = 0.9;
  } else if (isOkSign) {
    label = "OK";
    confidence = 0.86;
  } else if (isStopFiveFingers) {
    label = "STOP";
    confidence = 0.88;
  } else if (isCallFourFingers) {
    label = "CALL";
    confidence = 0.86;
  } else if (isYesThreeFingers) {
    label = "YES";
    confidence = 0.84;
  } else if (isOkSign) {
    label = "OK";
    confidence = 0.86;
  } else if (isPeace) {
    label = "PEACE";
    confidence = 0.84;
  } else if (palmSpread > openPalmThresh && fingersExtendedCount >= 3 && thumbToIndex > 0.09) {
    // Fallback STOP detection if hand is open but thumb detection fails
    label = "STOP";
    confidence = 0.78;
  } else if (thumbToIndex < 0.05 && fingersExtendedCount <= 2) {
    label = "WATER";
    confidence = 0.8;
  } else if (isIndexUp) {
    label = "RESTROOM";
    confidence = 0.8;
  }

  return { label, confidence };
}

// ----- MediaPipe Results -----
function onResults(results) {
  if (!cameraRunning) return;

  canvasCtx.save();
  canvasCtx.clearRect(0, 0, canvasEl.width, canvasEl.height);
  canvasCtx.drawImage(results.image, 0, 0, canvasEl.width, canvasEl.height);

  if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
    const landmarks = results.multiHandLandmarks[0];

    drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {
      color: "#22c55e",
      lineWidth: 3,
    });
    drawLandmarks(canvasCtx, landmarks, {
      color: "#e5e7eb",
      lineWidth: 1,
    });

    const { label, confidence } = classifySign(landmarks);
    labelEl.textContent = label;
    confEl.textContent = confidence.toFixed(2);

    if (label !== "Unknown" && label !== "No hand" && confidence > 0.7) {
      const phraseMap = {
        HELP: "I need help.",
        YES: "Yes.",
        NO: "No.",
        WATER: "I need water.",
        RESTROOM: "I need to use the restroom.",
        STOP: "Please stop.",
        CALL: "Please call someone.",
        OK: "Okay.",
        PEACE: "Please wait.",
      };
      speak(phraseMap[label] || label);
    }
  } else {
    labelEl.textContent = "No hand";
    confEl.textContent = "0.00";
  }

  canvasCtx.restore();
}

// Landing → App transition
const landingEl = document.getElementById("landing");
const appShellEl = document.getElementById("appShell");
const startAppBtn = document.getElementById("startApp");
const startAppHeroBtn = document.getElementById("startAppHero");
const scrollInfoBtn = document.getElementById("scrollInfo");
const gesturesInfoEl = document.getElementById("gesturesInfo");
const landingGesturesEl = document.getElementById("landingGestures");

function openApp() {
  if (!landingEl || !appShellEl) return;
  landingEl.classList.add("hidden");
  appShellEl.classList.remove("hidden");
  startCamera();
}

if (startAppBtn) startAppBtn.addEventListener("click", openApp);
if (startAppHeroBtn) startAppHeroBtn.addEventListener("click", openApp);

// Landing "View gestures" scrolls within landing (no camera prompt)
if (scrollInfoBtn && landingGesturesEl) {
  scrollInfoBtn.addEventListener("click", () => {
    landingGesturesEl.scrollIntoView({ behavior: "smooth" });
  });
} else if (scrollInfoBtn && gesturesInfoEl) {
  // Fallback if landing section isn't present
  scrollInfoBtn.addEventListener("click", openApp);
}