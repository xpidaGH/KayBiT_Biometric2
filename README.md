# KayBiT_Biometric2 — Affective-Sensing & Clinical Biometric Research Platform

> **Offline-First Biometric Facial Expression Analysis, Motion Tracking, Liveness Authentication, FACS Research Engine, and IndexedDB Behavioral Analytics for CS & Cognitive Science Students.**

---

## 📋 Overview

**KayBiT_Biometric2** is a browser-native biometric research platform designed for computer science students, AI researchers, and cognitive science laboratories. Powered by **MediaPipe FaceLandmarker (468 3D mesh points)**, **FACS (Facial Action Coding System) Action Units**, **Recharts**, and **IndexedDB persistent trial storage**, it delivers real-time affect detection, ocular fatigue monitoring, liveness verification, spike-linked journaling, and side-by-side trial comparison without requiring an external backend.

### 🌟 Key Capabilities
- **7 Specialized Workspaces**:
  1. **Live Vision Lab**: Real-time webcam or synthetic simulator stream with toggleable 3D facial mesh wireframe, iris gaze, pose skeleton, FACS heatmap, and 3D Euler head-axis overlays.
  2. **UX Testing Engine**: Live affective UX metrics (valence, arousal, engagement, frustration, confusion) with threshold alerting.
  3. **Liveness & Security**: Interactive anti-spoofing challenge suite (double-blink, head turn, smile vitality) and depth/micro-jitter verification.
  4. **FACS & Research Lab (`ClinicalResearchTab`)**: Continuous multi-frame recording, customizable CSV field selection, IndexedDB persistent buffer, unified single/overlay Recharts `LineChart`, Biometric Journal, and raw 3D landmark inspection.
  5. **Stack Switcher (A/B/C)**: Reference architectures for MediaPipe/WebGL, TFLite/NNAPI edge pipelines, and OpenFace desktop workflows.
  6. **Multi-Cam & DB Vault**: Multi-camera calibration guidance and SQLCipher AES-256 DDL schema exports.
  7. **CS Worksheets & Quizzes**: Interactive coursework exercises on EAR, MAR, FACS Action Units, and biometric security.
- **IndexedDB Stored Session Trends & Side-by-Side Overlay `LineChart`**:
  - Plot **Valence** (`-1.0` to `+1.0`) and **Arousal** (`0.0` to `1.0`) over elapsed session time for any saved IndexedDB session.
  - Switch the same `LineChart` into **Compare Two Sessions (Overlay)** mode to superimpose **Session A (Solid)** and **Session B (Dashed)** across **Valence + Arousal**, **Valence**, **Arousal**, **Engagement (%)**, **EAR**, **MAR**, **Frustration (%)**, **Confusion (%)**, **FACS AU04**, **FACS AU12**, **Head Pitch**, or **Head Yaw**, complete with `Seconds` vs `Frames` alignment, statistical delta cards ($\Delta = B - A$), and aligned Comparison CSV export.
- **Biometric Journal & Auto Spike Detection**:
  - Automatically scans saved IndexedDB trials for z-score peaks/drops and clinical threshold events (`EAR < 0.20`, `MAR > 0.36`, elevated frustration).
  - Click any spike pill, chart point, or frame scrubber to save, edit, filter, or delete time-stamped researcher observations in IndexedDB, and export lab notes to `.csv` or `.md`.
- **Customizable 5-Theme UI Switcher**:
  - Open **Theme Settings** in the top bar to switch instantly between *Editorial & Refined*, *Technical & Systematic*, *Warm & Approachable*, *Elegant Dark*, and *Vibrant Palette* (persisted in `localStorage`).
- **Multi-Platform Brand Identity & Squircle Icons**:
  - Dedicated squircle-masked app icons and brand logos sized for Desktop title bars (20×20px), Mobile app bars (28×28px), and Web headers / PWA favicons (40×40px).

---

## 🧪 How Students Can Test It

Follow this step-by-step workflow to exercise every feature in the browser without external tools.

### Step 1: Live Capture or Synthetic Expression Simulator
1. Open the application in your browser (default tab: **Live Vision Lab**).
2. Choose your input source in the top navigation bar:
   - **Webcam**: Click **Webcam** and grant camera permission to run live on-device tracking.
   - **Simulator** (no camera required): Keep **Simulator** selected and click expressions (`neutral`, `smile`, `frown`, `surprise`, `blink`, `head turn`) to drive real-time biometric metrics.
3. Verify live metrics update in the right-hand cards:
   - **Smile**: **FACS AU12** increases and **Valence** moves positive.
   - **Frown**: **FACS AU04** increases and **Frustration** rises.
   - **Blink**: **Eye Aspect Ratio (EAR)** dips below `0.20` and increments the blink counter.

### Step 2: Record & Save Sessions with Custom Metadata to IndexedDB
1. Switch to the **FACS & Research Lab** tab.
2. Optionally expand **CSV Export Metric Fields Configuration** to toggle column groups (`Basic Frame Info`, `Ocular Ratios`, `FACS Action Units`, `Head Pose`, `Affective Emotion Dynamics`, `Liveness`, `Key Anatomical 3D Points`, `Raw 468 Landmark JSON`).
3. Click **Start Continuous Recording**, trigger several synthetic expressions (or move in front of your webcam) for 5–10 seconds, then click **Stop Recording Session**.
4. Click **Save to DB** (or **Save to IndexedDB Buffer**) and fill in the research metadata:
   - **Experiment / Trial Name** (e.g., `N-Back Baseline Trial 1`)
   - **Researcher / Student Name**
   - **Subject / Participant ID** (e.g., `SUBJ-001`)
   - **Experiment Tags** (e.g., `baseline, resting`)
   - **Researcher Notes**
5. Repeat once more with different expressions (e.g., `frown` + `blink` labeled `Cognitive Stressor Trial 2`) so you have at least two saved trials in IndexedDB.
   - *Shortcut*: If your IndexedDB library is empty, click **Generate Sample Trial in IndexedDB** inside the **Biometric Journal** card to instantly create a 60-frame trial with realistic stress, fatigue, and smile spikes.

### Step 3: Visualize Valence & Arousal Trends and Compare Two Sessions on the `LineChart`
1. Scroll to **Stored Session Trends: Valence & Arousal Over Time** in **FACS & Research Lab**.
2. In **Single Session** mode, pick any saved trial from the dropdown to plot its **Valence** and **Arousal** waveforms alongside `Avg Valence`, `Avg Arousal`, and `Peak Arousal`.
3. Click **Compare Two Sessions (Overlay)** (or click **Compare** on any trial row / select two checkboxes and click **Compare Selected (2)**):
   - Choose **Session A (Solid Line)** and **Session B (Dashed Line)**, or click the **Swap** button.
   - Switch metrics across `Valence + Arousal`, `Valence`, `Arousal`, `Engagement (%)`, `EAR`, `MAR`, `Frustration (%)`, `Confusion (%)`, `FACS AU04`, `FACS AU12`, `Head Pitch`, and `Head Yaw`.
   - Toggle X-axis alignment between **Seconds** and **Frames**.
   - Inspect the **Side-by-Side Behavioral Summary & Statistical Deltas** cards ($\Delta$ Valence, $\Delta$ Engagement, and Emotion State Transition).
   - Click **Export Comparison CSV** to download an aligned dual-session comparison dataset.

### Step 4: Annotate Spikes in the Biometric Journal
1. Scroll to **Biometric Journal & Spike Annotation Log**.
2. Select a saved IndexedDB session and pick a biometric stream (`Frustration`, `Valence`, `Engagement`, `Confusion`, `EAR`, `MAR`, `AU04`, `AU12`).
3. Click any **Auto-Detected Biometric Spike** chip, click directly on the Recharts timeline, or drag the **Scrub Frame** slider.
4. Enter an observation (or click a **Quick Lab Note Template**) and submit **Save Time-Stamped Annotation**.
5. Reload the browser tab to confirm sessions and journal notes persist in IndexedDB, and test **Export Journal CSV** or **Lab Notes (.md)**.

### Step 5: Export Session CSVs & Switch UI Themes
1. Click **Export Current Session CSV** in the top action bar to immediately download the active recorded buffer (or live single-frame snapshot) for Excel, R, Python/Pandas, or SPSS.
2. In the **IndexedDB Persistent Research Buffer**, use **CSV** on individual cards or **Download Selected CSV** / **Export All** for batch multi-trial CSVs.
3. Click **Theme Settings** in the top navigation bar and switch across all 5 themes; reload the page to verify your selected theme persists via `localStorage`.

---

## 🏗️ Codebase Structure

```text
src/
├── App.tsx                          # Main shell, tab router, threshold alerts, squircle mask CSS var
├── index.css                        # Tailwind CSS v4 + 5 [data-theme] CSS variable definitions + .mask-squircle
├── data/
│   ├── biometricConfig.ts           # Centralized defaults, metric schemas, sample frame builder, DDL & snippets
│   └── svgAssets.ts                 # Centralized squircle SVG geometry, data URI, and multi-platform icon specs
├── types/
│   ├── biometrics.ts                # Core BiometricMetrics, ActionUnits, HardwareSettings, Point3D types
│   └── theme.ts                     # UI theme definitions and localStorage persistence helpers
├── utils/
│   ├── exportUtils.ts               # Single, snapshot, batch, and comparison CSV exporters + SQLCipher DDL
│   ├── sessionDb.ts                 # IndexedDB persistence for trials, metadata, and journal annotations
│   ├── faceLandmarker.ts            # MediaPipe FaceLandmarker & EAR/MAR/FACS processing
│   └── thresholdUtils.ts            # Real-time threshold breach evaluation & audio alarm synthesis
└── components/
    ├── Navbar.tsx                   # Top navigation bar, source toggle, Theme Settings trigger
    ├── BrandLogo.tsx                # Unified KBT squircle logo component (Web / Mobile / Desktop)
    ├── ThemeSettingsModal.tsx       # Centered 5-theme selector modal
    ├── ClinicalResearchTab.tsx      # FACS & Research Lab workspace
    ├── StoredSessionTrendsChart.tsx # Unified IndexedDB LineChart (Single Valence/Arousal + Overlay Compare)
    ├── BiometricJournalSection.tsx  # Spike detection & persistent IndexedDB observation journal
    ├── LiveCameraFeed.tsx           # Webcam / synthetic vision canvas + overlays
    ├── PerformanceBar.tsx           # Delegate, precision, FPS, resolution & threshold controls
    ├── UxTestingTab.tsx             # UX affect telemetry view
    ├── LivenessSecurityTab.tsx      # Anti-spoofing challenge suite
    ├── StackArchitectureTab.tsx     # Stack A/B/C architecture comparison
    ├── MultiCamAndSecurityGuide.tsx # Multi-camera & SQLCipher vault guide
    └── StudentWorksheetsTab.tsx     # CS curriculum worksheets & quizzes
```

---

## 📦 Cross-Platform Packaging & Deployment Guide

This application can run locally in a browser, compile into native desktop/mobile binaries, run inside containers, or build automatically via CI/CD.

### 1. Local Development Setup (Node.js)
- **Prerequisites**: Node.js `v18+` and `npm v9+`
```bash
npm install          # Install dependencies
npm run dev          # Start Vite dev server on http://localhost:3000
npm run lint         # Run TypeScript typecheck (tsc --noEmit)
npm run build        # Build production static bundle to dist/
```

### 2. Desktop Packaging (Tauri & Electron)
- **Tauri (Lightweight Native Installers — Windows `.msi`/`.exe`, macOS `.dmg`/`.app`, Linux `.deb`/`.AppImage`)**:
  ```bash
  npm install -D @tauri-apps/cli
  npx tauri init
  # Point src-tauri/tauri.conf.json build.distDir to "../dist" and devPath to "http://localhost:3000"
  npm run build
  npx tauri build
  ```
- **Electron (`electron-builder`)**:
  ```bash
  npm install -D electron electron-builder wait-on concurrently
  # Configure electron/main.js to load http://localhost:3000 in dev or ../dist/index.html in production
  npm run build
  npx electron-builder
  ```

### 3. Mobile Packaging (Capacitor — iOS `.ipa` & Android `.apk`/`.aab`)
```bash
npm install @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npx cap init "KayBiT_Biometric2" "com.kaybit.biometric2" --web-dir dist
npm run build
npx cap add ios
npx cap add android
npx cap sync
```

### 4. Containerization (Docker & Nginx)
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```
```bash
docker build -t kaybit-biometric2:latest .
docker run -p 8080:80 kaybit-biometric2:latest
```

### 5. Air-Gapped Offline Laboratory Workstations
1. Download `@mediapipe/tasks-vision` `.wasm` runtime files and `face_landmarker.task`.
2. Place them inside `/public/models/`.
3. Point MediaPipe initialization in `src/utils/faceLandmarker.ts` to `/models/face_landmarker.task` so classrooms with zero internet access run inference offline.

### 6. Automated Multi-Platform CI/CD & Production Code Signing
See **`GitHub_Actions.md`** in the repository root for the complete parallel build matrix workflow (`macos-latest`, `windows-latest`, `ubuntu-latest`), Base64 secret encoding/decoding (Bash & PowerShell), dynamic `exportOptions.plist` injection, TestFlight & Google Play Internal Track publishing, automated changelogs on GitHub Releases, and Slack/Discord/Email build notifications.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | React 19 + TypeScript + Vite 6 |
| **Styling & UI** | Tailwind CSS v4 + CSS Custom Property Themes + Lucide React |
| **Vision Engine** | MediaPipe `@mediapipe/tasks-vision` (468 3D Landmarks) |
| **Signal & FACS Analytics** | Custom FACS Action Unit Extractor, EAR/MAR, and Z-Score Spike Detector |
| **Charts** | Recharts (Live Telemetry, IndexedDB Valence/Arousal, Overlay Comparison, Journal Timeline) |
| **Persistence** | Browser IndexedDB (`KayBiT_Biometric2_DB`) + `localStorage` Theme Store |
| **Export Formats** | CSV (Single, Snapshot, Batch, Comparison Delta, Journal), JSON, Markdown (`.md`) |

---

## 📄 License & Educational Use

Developed for academic instruction and coursework in affective computing, human-computer interaction (HCI), and edge computer vision.
