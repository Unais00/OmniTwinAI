# ⚙️ OmniTwin AI — Industrial Predictive Maintenance & 3D Digital Twin Platform

[![React](https://img.shields.io/badge/React-19.0-61dafb?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178c6?logo=typescript)](https://www.typescriptlang.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![Three.js](https://img.shields.io/badge/Three.js-R3F-black?logo=three.js)](https://threejs.org/)
[![Python](https://img.shields.io/badge/Python-3.10+-3776ab?logo=python)](https://www.python.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## 📑 Table of Contents
1. [Project Abstract](#1-project-abstract)
2. [Key Platform Features](#2-key-platform-features)
3. [Advantages & Disadvantages](#3-advantages--disadvantages)
4. [System Architecture](#4-system-architecture)
5. [Technical Terms Dictionary](#5-technical-terms-dictionary)
6. [Codebase & File Directory](#6-codebase--file-directory)
7. [Getting Started & Installation](#7-getting-started--installation)
8. [API Endpoints](#8-api-endpoints)

---

## 1. Project Abstract

In modern industrial facilities (power generation plants, manufacturing assembly lines, aerospace systems, and mining operations), heavy rotating equipment relies fundamentally on high-precision mechanical **ball and roller bearings**. Unexpected bearing failure is the leading cause of catastrophic machine breakdown, resulting in millions of dollars in unplanned downtime, emergency maintenance costs, and severe safety hazards.

**OmniTwin AI** is an end-to-end **Cyber-Physical Predictive Maintenance (PdM) & 3D Digital Twin Platform**. By combining high-frequency vibration signal processing (FFT, Hilbert envelope demodulation), statistical moment analysis (Kurtosis, Crest Factor, RMS), unsupervised Machine Learning (Isolation Forests), and Explainable AI (SHAP), OmniTwin AI identifies microscopic mechanical defects weeks before human operators can perceive them. 

The system pairs continuous telemetry with an interactive **3D spatial Digital Twin**, forecasts the **Remaining Useful Life (RUL)** using Weibull hazard degradation modeling, provides audible mechanical **acoustic sonification**, and automatically dispatches prescriptive maintenance work orders to ensure zero unplanned downtime.

---

## 2. Key Platform Features

### 🎮 1. Interactive 3D Spatial Digital Twin
* **360° Hardware-Accelerated 3D Simulation**: Real-time rendering of motor and bearing assemblies with OrbitControls (rotate, pan, zoom).
* **Defect Hotspot Highlighting**: Dynamically generates pulsating red/amber 3D defect meshes on inner or outer raceways when damage is detected, complete with on-hover HUD tooltips.
* **Exploded View Disassembly Slider ($0\% - 100\%$)**: Axially separates the outer ring, ball cage, rolling balls, and inner raceway along the Z-axis for internal mechanical inspection.
* **HDRI Atmosphere & Material Selector**: Customizable lighting environments (Studio, Industrial Warehouse, Sunset, City) and metal finishes (Electric Cyan, Titanium Monochrome, Emerald, Ruby Crimson, Amber Gold).

### ⏳ 2. Remaining Useful Life (RUL) Prognostics
* **Health Index Gauge ($0 - 100\%$)**: Real-time health decay metric based on ISO 10816-3 vibration severity zones (Zone A, B, C, D).
* **Weibull Degradation Modeling**: Computes estimated remaining operational hours and days with 90% confidence variance intervals ($[\text{Lower}_h - \text{Upper}_h]$).
* **10-Step Degradation Trajectory Timeline**: Forward-looking health index degradation forecast from $T_0$ (now) to the failure horizon ($T + \text{RUL}$).

### 🎧 3. Acoustic Vibration Sonification (Audio Player)
* **Web Audio API Sound Synthesizer**: Converts ultrasonic accelerometer data into audible sound waves for auditory inspection.
* **Selectable Biquad Filters**:
  * **Raw Audio**: Unfiltered physical mechanical noise.
  * **3.2 kHz Resonance**: Isolates bearing structural ringing and spall impacts.
  * **>1.2 kHz High-Frequency Friction**: Isolates surface scuffing and lubrication breakdown.
* **Multi-Band Canvas Equalizer**: Animated real-time frequency bar visualizer.

### 🔍 4. Explainable AI (XAI) & SHAP Attributions
* **Transparent AI Decisions**: Quantifies the mathematical percentage contribution of each physical feature (e.g. Kurtosis: 64%, High-Freq Ratio: 22%) to eliminate "black-box" uncertainty.
* **Threat Intelligence & Attribution Box**: Natural-language root-cause summary explaining exact mechanical failure mechanisms.

### 📋 5. Prescriptive Maintenance & Work Order Dispatch
* **Automated Action Dispatch**: Instant conversion of diagnostic insights into official maintenance work orders.
* **Work Order Lifecycle Tracking**: Full CRUD management across `PENDING`, `IN_PROGRESS`, `COMPLETED`, and `CANCELLED` statuses.
* **Technician Assignment & Downtime Estimation**: Designates engineers, priority levels (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`), and estimated downtime windows.

### 📊 6. Multi-Dataset Comparative Benchmarking
* **Side-by-Side Diagnostic Matrix**: Compare any two recorded datasets (e.g., historical baseline vs. current degraded state).
* **Delta Divergence Cards**: Instant percentage change calculations ($\Delta$ RMS vibration, $\Delta$ Kurtosis, $\Delta$ RUL).

### 📑 7. Automated Executive PDF Engineering Dossiers
* **One-Click Section 4 Exporter**: Generates multi-page engineering reports containing ISO severity tables, vector charts, degradation curves, and maintenance sign-off sections using ReportLab.

### 📡 8. Real-Time WebSocket Telemetry Stream
* **10 Hz Real-Time Broadcast**: Streams live motor RPM, waveform time series, FFT spectrums, and live RUL updates across multiple machine operating scenarios (`Nominal`, `Inner Race Fault`, `Outer Race Fault`, `High Load Degradation`).

---

## 3. Advantages & Disadvantages

### 🌟 Advantages
1. **Zero Unplanned Downtime**: Shifts plant operations from costly reactive firefighting to proactive, planned maintenance.
2. **Early Fault Detection**: Statistical Kurtosis and envelope demodulation detect sub-surface metal fatigue weeks before vibration becomes physically noticeable.
3. **Intuitive 3D Cyber-Physical Visibility**: Technicians can visually pinpoint the exact defect location without dismantling physical machinery.
4. **Explainable & Trustworthy**: SHAP values eliminate the "black box" stigma of AI by mathematically justifying every alarm.
5. **Auditory Sensory Verification**: Enables engineers to "listen" to bearing noise remotely via Acoustic Sonification.
6. **High Performance & Responsive**: Route-level bundle splitting (`React.lazy`) reduced entry bundle size by 99.8% (<11 kB initial load).
7. **Adaptive Dual Theme**: Fully optimized for dark operation control rooms and high-contrast, pure-white light mode on mobile tablets.

### ⚠️ Limitations & Disadvantages
1. **Sensor Quality Dependency**: Accuracy relies on high-frequency, low-noise industrial piezoelectric accelerometer inputs ($\ge 12\text{ kHz}$).
2. **Baseline Calibration Requirement**: Accurate RUL modeling requires initial operational baseline data or nominal RPM reference points.
3. **Hardware Acceleration**: Interactive 3D WebGL / Three.js rendering performs best on devices with dedicated GPU hardware acceleration.

---

## 4. System Architecture

```mermaid
flowchart TD
    subgraph Data Layer
        A["Accelerometers & IoT Sensors"] --> B["WebSocket Telemetry Stream / File Upload"]
    end

    subgraph Backend Core (Python / FastAPI)
        B --> C["Signal Processing Engine\n(FFT & Hilbert Envelope)"]
        C --> D["Feature Extractor\n(RMS, Kurtosis, Crest Factor)"]
        D --> E["Machine Learning Anomaly Classifier"]
        D --> F["SHAP Explainability Engine"]
        D --> G["Weibull RUL Prognostics Engine"]
        E & F & G --> H["SQLAlchemy ORM & SQLite Database"]
        H --> I["ReportLab PDF Compilation Engine"]
    end

    subgraph Frontend Client (React 19 / TypeScript)
        C & E & F & G --> J["FastAPI REST API & WebSockets"]
        J --> K["3D Digital Twin (Three.js / R3F)"]
        J --> L["Live Oscilloscope & Radar Gauges"]
        J --> M["Acoustic Sonification Audio Synthesizer"]
        J --> N["Maintenance Work Order Dispatcher"]
        J --> O["Multi-Dataset Comparative Matrix"]
    end
```

---

## 5. Technical Terms Dictionary

* **RPM (Revolutions Per Minute)**: Rotational speed of the shaft. Standard industrial motors operate at $\sim 1,772 - 1,797\text{ RPM}$.
* **Kurtosis**: 4th central moment of vibration. Healthy baseline is $\approx 3.0$. Microscopic raceway cracks cause sharp shock impacts that spike Kurtosis to $5.0 - 15.0+$, serving as the primary early warning indicator of metal fatigue.
* **RMS Vibration ($g$)**: Root Mean Square vibration energy. Measures overall machine shaking intensity.
* **Crest Factor**: Ratio of peak shock amplitude to RMS vibration. High values indicate isolated mechanical impacts.
* **BPFI / BPFO**: Ball Pass Frequency of Inner / Outer ring. Characteristic frequencies produced as balls strike raceway defects.
* **ISO 10816-3**: International standard categorizing machine health into Zone A (Good), Zone B (Acceptable), Zone C (Warning), and Zone D (Critical).
* **RUL (Remaining Useful Life)**: Estimated time in hours/days before machine degradation reaches failure criteria.

---

## 6. Codebase & File Directory

```
OMNI/
├── README.md                                 # Master Project Documentation
├── OMNITWIN/
│   ├── backend/
│   │   ├── main.py                           # FastAPI Entrypoint, Signal Processing & PDF Exporter
│   │   ├── models.py                         # SQLAlchemy Database ORM Models
│   │   ├── database.py                       # Database Engine & Session Provider
│   │   ├── crud.py                           # Database Query & Mutation Operations
│   │   ├── live_stream.py                    # Real-Time WebSocket Telemetry Generator
│   │   ├── test_verification.py              # Automated Unit & Integration Test Suite
│   │   ├── requirements.txt                  # Python Backend Dependencies
│   │   └── generated/                        # Server Storage (PDF reports, plots, history cache)
│   ├── src/
│   │   ├── App.tsx                           # React Router 7 with Lazy-Loaded Routes
│   │   ├── main.tsx                          # DOM Bootstrap & Context Mounting
│   │   ├── DatasetValidator.jsx              # Client-Side Upload Integrity Validator
│   │   ├── context/
│   │   │   ├── AnalysisContext.tsx           # Global Analysis & Telemetry Store
│   │   │   ├── LiveStreamContext.tsx         # WebSocket Stream Connection Store
│   │   │   └── ThemeContext.tsx              # Dark / Pure-White Theme Store
│   │   ├── components/
│   │   │   ├── DigitalTwin/
│   │   │   │   ├── Scene.jsx                 # Three.js Viewport, Lighting & Controls
│   │   │   │   ├── Bearing.jsx               # 3D Mesh Geometry, Exploded View & Hotspots
│   │   │   │   └── BearingInfo.jsx           # Telemetry HUD Component Status Card
│   │   │   ├── charts/
│   │   │   │   ├── AcousticPlayer.tsx        # Web Audio API Sonification & Canvas EQ
│   │   │   │   ├── ComparativeAnalysisModal.tsx # Multi-Dataset Benchmark Modal
│   │   │   │   ├── LiveOscilloscope.tsx      # Time-Series Vibration Oscilloscope
│   │   │   │   └── LiveSpectrumAnalyzer.tsx  # FFT Frequency Spectrum Visualizer
│   │   │   └── cards/
│   │   │       └── WorkOrderModal.tsx        # Prescriptive Work Order Dispatch Modal
│   │   ├── pages/
│   │   │   ├── Dashboard.tsx                 # Control Room Overview & Radar Gauges
│   │   │   ├── Analysis.tsx                  # Machine Diagnostics, RUL & XAI SHAP
│   │   │   ├── DigitalTwin.tsx               # 3D Simulation & Disassembly Stage
│   │   │   ├── Upload.tsx                    # Ingestion Portal & Processing Pipeline
│   │   │   ├── Reports.tsx                   # Executive Dossiers & PDF Exporter
│   │   │   ├── AnomalyHistory.tsx            # Historical Anomaly Archive
│   │   │   ├── Users.tsx                     # Role-Based Access Control
│   │   │   ├── Settings.tsx                  # 3D Preferences & Thresholds
│   │   │   ├── HelpSupport.tsx               # Industrial Math & FAQ Guide
│   │   │   └── Login.tsx                     # User Authentication
│   │   └── styles/
│   │       ├── dashboard.css                 # Master Design System (Dark/Light tokens)
│   │       └── upload.css                    # Upload Pipeline & Dropzone Styles
│   ├── package.json                          # Frontend Dependencies & Scripts
│   └── vite.config.ts                        # Rollup Manual Chunk Code-Splitting Config
```

---

## 7. Getting Started & Installation

### Prerequisites
* **Node.js**: v18.0 or higher
* **Python**: v3.10 or higher

### 1. Backend Setup
```bash
# Navigate to backend directory
cd OMNITWIN/backend

# Create and activate Python virtual environment
python -m venv venv
# On Windows:
venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start FastAPI server
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
*Backend API Documentation (Swagger UI): `http://localhost:8000/docs`*

### 2. Frontend Setup
```bash
# Navigate to frontend directory
cd OMNITWIN

# Install npm dependencies
npm install

# Start Vite development server
npm run dev
```
*Frontend Application: `http://localhost:5173`*

### 3. Run Automated Tests
```bash
cd OMNITWIN/backend
python test_verification.py
```

---

## 8. API Endpoints Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/upload` | Ingest vibration dataset (`.mat`, `.csv`), compute FFT, ML anomaly score, SHAP attributions, and RUL prognostics. |
| `GET` | `/api/history` | Retrieve historical analysis records. |
| `GET` | `/api/reports/pdf/{analysis_id}` | Generate and download formal Section 4 PDF engineering dossier with vector degradation curves. |
| `GET` | `/api/work-orders` | List all maintenance work orders. |
| `POST` | `/api/work-orders` | Create a new prescriptive maintenance work order. |
| `PATCH` | `/api/work-orders/{id}/status` | Update work order status (`PENDING`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`). |
| `POST` | `/api/analysis/compare` | Compute side-by-side comparative benchmark divergence matrix between two datasets. |
| `WS` | `/ws/live-stream` | Real-time WebSocket telemetry stream (10 Hz) with dynamic scenario switching. |

---

## 📜 License
Distributed under the MIT License. See `LICENSE` for more information.
