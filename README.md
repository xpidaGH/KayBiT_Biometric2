# KayBiT_Biometric2 — Affective-Sensing & Clinical Biometric Research Platform

> **Offline-First Biometric Facial Expression Analysis, Motion Tracking, Liveness Authentication, and FACS Research Engine for CS & Cognitive Science Students.**

---

## 📋 Overview

**KayBiT_Biometric2** is a high-performance, browser-native biometric research platform designed for computer science students, AI researchers, and cognitive science laboratories. Built with **MediaPipe FaceLandmarker (478 3D mesh points)**, **FACS (Facial Action Coding System) Action Units**, and **IndexedDB persistent trial storage**, it provides real-time affect detection, micro-expression tracking, liveness verification, and side-by-side behavioral trial comparison without requiring external backend servers.

### 🌟 Key Capabilities
- **478 3D Landmark Facial Mesh**: Real-time tracking at 30–60 FPS with MediaPipe Vision Tasks.
- **FACS Action Unit Extraction**: Tracks AU04 (Brow Lowerer), AU12 (Lip Corner Puller), AU01/AU02 (Inner/Outer Brow Raiser), AU09 (Nose Wrinkler), AU15 (Lip Corner Depressor), and head orientation pose (Pitch, Yaw, Roll).
- **Biometric Affect Streams**: Calculates real-time **Valence** (-1.0 to +1.0), **Engagement** (0–100%), **Frustration**, **Confusion**, **Eye Aspect Ratio (EAR / Blink Rate)**, and **Mouth Aspect Ratio (MAR)**.
- **Liveness & Anti-Spoofing Engine**: Detects micro-jitter, 3D depth variance, and active blink patterns to prevent spoofing.
- **IndexedDB Persistent Trial Storage**: Store multi-frame experimental trials permanently in browser local database storage.
- **Custom Research Metadata Tagging**: Attach Experiment/Trial Name, Subject/Participant ID, Researcher Name, Conditions/Tags, and Qualitative Notes to every trial.
- **Side-by-Side Behavioral Comparison**: Overlay two experimental trials on a synchronized Recharts graph, calculate statistical deltas ($\Delta$ Valence, $\Delta$ Engagement, $\Delta$ EAR/MAR), and track emotion transitions.
- **Multi-Format Export**: Export single-trial frame-by-frame CSVs, batch zip/CSV bundles, and aligned comparison reports for Python (Pandas), R, or Excel.

---

## 🧪 How Students Can Test It

Follow this step-by-step practical guide to test the biometric engine, record trials, tag metadata, and perform side-by-side behavioral comparisons.

### Step 1: Live Webcam Capture & Camera Calibration
1. Open the application preview.
2. In the **Live Affective Sensing** tab, click **Start Webcam Capture**.
3. Allow browser camera permissions.
4. Observe the live 3D facial mesh overlay, frame-per-second (FPS) counter, and real-time biometric gauge cards.
5. **Test Facial Action Unit (FACS) Movements**:
   - **Smile Broadly**: Watch **FACS AU12 (Lip Corner Puller)** increase and **Valence** shift positive (+0.80).
   - **Furrow Brows**: Watch **FACS AU04 (Brow Lowerer)** rise, signaling **Frustration** or high cognitive load.
   - **Blink Repeatedly**: Observe **Eye Aspect Ratio (EAR)** dip below `0.20`, triggering the blink detector.
   - **Open Mouth**: Watch **Mouth Aspect Ratio (MAR)** spike above `0.50`.

### Step 2: Synthetic Trial Generator (For Offline & Lab Testing)
If you don't have a webcam available or want to run automated batch testing:
1. Navigate to the **Clinical & Academic Research** tab.
2. Click **Generate Synthetic Trial Data** in the top action bar.
3. Select an experimental condition scenario:
   - *Cognitive Stress Task* (Elevated AU04, lower valence, fluctuating MAR)
   - *Rest Baseline Test* (Neutral valence, low MAR, steady EAR)
   - *Deep Focus / N-Back Reading* (High engagement, low blink frequency)
   - *Speech / Reading Trial* (Cyclic MAR oscillations)
4. The system will automatically populate IndexedDB with realistic 100+ frame time-series streams.

### Step 3: Custom Research Metadata Tagging
When saving a recorded webcam trial or editing an existing saved trial:
1. Click **Save Session to IndexedDB** after stopping a recording, or click **Edit Meta** on any trial card in the library.
2. Fill in the standardized academic research fields:
   - **Experiment / Trial Name**: e.g., `Cognitive Stress Load - N-Back Task B`
   - **Researcher Name**: e.g., `Alex Chen, Lab Lead`
   - **Subject / Participant ID**: e.g., `SUBJ-2026-042`
   - **Experiment Tags / Conditions**: e.g., `baseline, high-stress, FACS-AU04, fatigue-study`
   - **Researcher Notes**: e.g., `Participant exhibited increased blink rate during phase 2 arithmetic stressor.`
3. Click **Save Session to IndexedDB** or **Save Metadata Changes**.

### Step 4: Side-by-Side Behavioral Comparison View
1. In the **Clinical & Academic Research** tab, locate the **Saved Experimental Trials Library**.
2. Select two trial checkboxes or click the **Side-by-Side Compare** button at the top (or click **Compare** on any individual trial card).
3. In the **Side-by-Side Behavioral Trial Comparison** modal:
   - **Select Trials**: Choose **Session A** (Cyan Stream) and **Session B** (Amber Stream) or click the **Swap** button ($\leftrightarrow$).
   - **Metric Tabs**: Switch between overlaid Recharts metrics: *Valence*, *Engagement (%)*, *EAR*, *MAR*, *Frustration*, *Confusion*, *FACS AU04*, *FACS AU12*, or *Head Pitch*.
   - **Axis Mode**: Toggle between **Frame Index** (`#1, #2...`) and **Seconds** (`0.0s, 0.1s...`).
   - **Statistical Delta Summary**: Review side-by-side cards displaying $\Delta$ Valence, $\Delta$ Engagement, $\Delta$ EAR/MAR, and the automated emotion state transition indicator (e.g. `Neutral` $\rightarrow$ `Focused`).

### Step 5: Exporting Reports & Datasets
- **Single Trial CSV**: Click **Export CSV** on any trial card to download a full frame-by-frame CSV matrix (`timestamp`, `valence`, `engagement`, `earAverage`, `mar`, `au04`, `au12`, `pitch`, `yaw`).
- **Comparison Report CSV**: Click **Export Comparison CSV** inside the Side-by-Side Comparison modal to download aligned time-series data with summary delta headers.

---

## 📦 Cross-Platform Packaging & Deployment Guide

This section explains how to run the application locally, bundle it into standalone desktop installers (Electron / Tauri), containerize it with Docker, or deploy it to cloud platforms.

### 1. Local Development Setup (Node.js)

#### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher (or `bun`)

#### Installation & Execution
```bash
# Clone repository
git clone https://github.com/your-org/KayBiT_Biometric2.git
cd KayBiT_Biometric2

# Install dependencies
npm install

# Start local development server (runs on port 3000)
npm run dev

# Lint & typecheck
npm run lint

# Build production SPA assets
npm run build
```

---

### 2. Desktop Packaging (Electron & Tauri)

Transform the web platform into a standalone native desktop application for offline laboratory workstations.

#### Option A: Packaging with Electron

1. Install Electron dependencies:
   ```bash
   npm install -D electron electron-builder wait-on concurrently
   ```

2. Create `electron/main.js`:
   ```javascript
   const { app, BrowserWindow } = require('electron');
   const path = require('path');

   function createWindow() {
     const win = new BrowserWindow({
       width: 1440,
       height: 900,
       title: "KayBiT Biometric Research Platform",
       webPreferences: {
         nodeIntegration: false,
         contextIsolation: true,
       }
     });

     if (process.env.NODE_ENV === 'development') {
       win.loadURL('http://localhost:3000');
     } else {
       win.loadFile(path.join(__dirname, '../dist/index.html'));
     }
   }

   app.whenReady().then(createWindow);
   app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
   ```

3. Build desktop installers:
   ```bash
   # Windows (.exe), macOS (.dmg/.app), Linux (.AppImage)
   npx electron-builder
   ```

#### Option B: Packaging with Tauri (Lightweight < 15MB Binary)

1. Initialize Tauri in the project:
   ```bash
   npm install -D @tauri-apps/cli
   npx tauri init
   ```
2. Set build directory in `src-tauri/tauri.conf.json`:
   ```json
   "build": {
     "distDir": "../dist",
     "devPath": "http://localhost:3000"
   }
   ```
3. Build native desktop binary:
   ```bash
   npx tauri build
   ```

---

### 3. Containerization (Docker & Cloud Run)

Containerize the production build for cloud deployment or air-gapped server environments.

#### Dockerfile
Create a `Dockerfile` at the root directory:

```dockerfile
# Stage 1: Build static assets
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Serve with Nginx
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

#### Nginx Configuration (`nginx.conf`)
```nginx
server {
    listen 80;
    server_name localhost;

    location / {
        root /usr/share/nginx/html;
        index index.html;
        try_files $uri $uri/ /index.html;
    }
}
```

#### Build & Run Docker Container
```bash
# Build image
docker build -t kaybit-biometric:latest .

# Run container on port 8080
docker run -p 8080:80 kaybit-biometric:latest
```

---

### 4. Cloud Deployment (Vercel, Netlify, Cloud Run)

- **Vercel / Netlify**: Connect your GitHub repository. Build command: `npm run build`, Output directory: `dist`.
- **Google Cloud Run**:
  ```bash
  gcloud run deploy kaybit-biometric \
    --source . \
    --platform managed \
    --region us-central1 \
    --allow-unauthenticated
  ```

---

### 5. Air-Gapped Offline Laboratory Workstations

To run MediaPipe FaceLandmarker on lab PCs with no internet connectivity:
1. Download `@mediapipe/tasks-vision` WASM assets (`face_landmarker.task` and `.wasm` files).
2. Place them into the `/public/models/` folder.
3. Update the MediaPipe initialization URL in `src/utils/faceLandmarker.ts` to reference local `/models/face_landmarker.task`.

---

## 🛠️ Tech Stack & Architecture

| Layer | Technology |
| :--- | :--- |
| **Framework** | React 19 + TypeScript + Vite 6 |
| **Styling & UI** | Tailwind CSS v4 + Lucide React Icons + Motion |
| **Vision AI Engine** | MediaPipe `@mediapipe/tasks-vision` (478 3D Landmarks) |
| **Biometric Analytics** | Custom FACS Action Unit Extractor & EAR/MAR Signal Processors |
| **Data Visualization** | Recharts (Synchronized Overlaid Time-Series Line Charts) |
| **Data Persistence** | Browser Native IndexedDB API |
| **Export Formats** | CSV (Comma Separated Values), JSON |

---

## 📄 License & Usage

Developed for educational and academic research purposes in affective computing, human-computer interaction (HCI), and computer vision. free to use and extend for student research projects and coursework.
