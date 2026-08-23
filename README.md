# 🌉 The Communication Bridge
### Real-Time Sign-to-Speech Web Application

An accessible, lightweight, privacy-focused web application that translates hand gestures into spoken phrases in real time using your device's camera. Designed especially for emergencies and rapid everyday communication.

---

## 📖 Overview

**The Communication Bridge** enables individuals with speech or hearing impairments to express urgent needs quickly. By combining real-time on-device computer vision with native browser text-to-speech synthesis, the app converts distinct hand gestures into clear voice announcements — without requiring specialized hardware, sensors, or cloud backends.

---

## ✨ Key Features

- ⚡ **Real-Time On-Device Hand Tracking**: Powered by Google MediaPipe Hands to detect 21 3D hand landmarks at high frame rates.
- 🗣️ **Instant Speech Synthesis**: Converts recognized signs into spoken words via the native Web Speech API (`SpeechSynthesis`).
- 🔒 **100% Privacy & Security**: All video and gesture calculations run entirely inside your browser. No video feeds or audio recordings are transmitted or stored.
- 🚨 **Emergency-First Gesture Set**: Optimized for high-priority needs (Help, Water, Restroom, Stop, Call, Yes/No, etc.).
- 🎨 **Modern Dark Glassmorphic UI**: Includes a landing page, live video preview, landmark skeleton visualization, real-time sign badge, and confidence meter.
- 🎛️ **Full User Controls**: Toggle camera feed on/off and mute/unmute speech synthesis on demand.
- 🚀 **Zero Build Step**: Built with pure HTML5, Vanilla CSS3, and modern JavaScript (ES6+). Ready to run in any browser.

---

## 🖐️ Supported Gestures & Phrase Mappings

| Gesture Name | Physical Pose Description | Spoken Phrase | Typical Use Case |
| :--- | :--- | :--- | :--- |
| **HELP** | 👍 Thumbs-up (Thumb up, other fingers curled) | *"I need help."* | Immediate emergency assistance |
| **YES** | 🤟 3 fingers open (Index, Middle, Ring up, thumb closed) | *"Yes."* | Affirmative response |
| **NO** | 👎 Thumbs-down (Thumb pointing down, other fingers curled) | *"No."* | Negative response |
| **STOP** | ✋ Open palm (All 5 fingers extended and spread) | *"Please stop."* | Halting an action or boundary setting |
| **WATER** | 🤏 Pinch (Thumb and index fingertip touching, others curled) | *"I need water."* | Hydration / basic survival needs |
| **OK** | 👌 OK Sign (Thumb + index touching, other 3 fingers up) | *"Okay."* | Confirmation or agreement |
| **RESTROOM** | ☝️ Index point (Index finger pointing up, others curled) | *"I need to use the restroom."* | Bathroom / restroom request |
| **CALL** | 🖖 4 fingers open (4 fingers extended, thumb curled) | *"Please call someone."* | Requesting a phone call or alert |
| **PEACE** | ✌️ V-sign (Index and middle fingers extended, others curled) | *"Please wait."* | Requesting patience or a moment |

---

## 🛠️ Technology Stack

- **Markup & Layout**: HTML5 Semantic Elements
- **Styling**: Vanilla CSS3 (Custom design system, CSS Grid/Flexbox, Glassmorphism, animations)
- **Computer Vision & Tracking**: [Google MediaPipe Hands](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker) (v0.4.16)
- **Audio Output**: Web Speech API (`window.speechSynthesis`)
- **Camera Capture**: WebRTC Media Devices API (`navigator.mediaDevices.getUserMedia`)

---

## 🚀 Getting Started

### Prerequisites
- A modern web browser supporting WebRTC and Web Speech API (Google Chrome, Microsoft Edge, Brave, Firefox, or Safari).
- A working webcam or built-in camera.

### Running Locally

Because modern web browsers enforce security restrictions on camera access (`getUserMedia`) from raw `file:///` URLs, you should serve the directory using any lightweight local HTTP server:

#### Option 1: Using Python
```bash
# Navigate to the project directory
cd Real-Time-Sign-to-Speech-Website

# Python 3
python -m http.server 8000
```
Then open [http://localhost:8000](http://localhost:8000) in your browser.

#### Option 2: Using Node.js (`npx serve` or `http-server`)
```bash
# Run with npx serve
npx serve .
```

#### Option 3: Using VS Code Live Server
1. Open the project folder in **Visual Studio Code**.
2. Right-click [`index.html`](file:///e:/demo/Real-Time-Sign-to-Speech-Website/index.html) and select **"Open with Live Server"**.

---

## 💡 How to Use

1. **Launch the App**: Click **"Start Communication"** on the landing page.
2. **Allow Camera Access**: When prompted by your browser, grant permission to use your camera.
3. **Position Your Hand**: Stand/sit approximately 40–70 cm (1.5–2.5 feet) from the camera in good lighting.
4. **Perform a Gesture**: Hold the gesture steadily in view of the camera.
5. **Speech Feedback**: The application will display the green hand skeleton, show the detected sign & confidence score, and speak the corresponding phrase aloud.

---

## 📂 Project Structure

```
Real-Time-Sign-to-Speech-Website/
├── index.html       # Landing page structure and application UI layout
├── style.css        # Glassmorphic dark styling, responsive grid, and components
├── app.js           # MediaPipe camera integration, landmark heuristics & speech synthesis
└── README.md        # Project documentation
```

---

## 🔬 How It Works (Under the Hood)

1. **Video Stream**: Captures 640×480 video frames from the webcam via `navigator.mediaDevices.getUserMedia`.
2. **Landmark Extraction**: MediaPipe Hands evaluates the frame and returns 21 normalized 3D coordinates ($x, y, z$) for wrist, knuckle (MCP), joint (PIP/DIP), and fingertip positions.
3. **Heuristic Pose Classification**:
   - Measures Euclidean distance between wrist ($L_0$) and fingertips ($L_4, L_8, L_{12}, L_{16}, L_{20}$) relative to MCP bases.
   - Determines finger extension states (extended vs. curled) against dynamic thresholds.
   - Evaluates thumb orientation and inter-fingertip proximities (e.g., thumb-to-index pinch distance for `WATER` and `OK`).
4. **Speech Output & Debouncing**:
   - When a sign is detected with confidence $> 0.70$, `speak()` is triggered.
   - A 2-second rate-limiting debounce prevents repeated audio stuttering when holding the same gesture.

---

## 🛡️ Privacy & Security

- **No Remote Streaming**: Video never leaves the device.
- **No Data Collection**: No cookies, tracking scripts, or external telemetry.
- **Client-Side Only**: Can operate offline after initial script caching.

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
