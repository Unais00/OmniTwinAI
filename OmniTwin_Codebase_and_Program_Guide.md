# OmniTwin AI — Codebase & Program Directory Guide

---

## 1. Project Architecture Overview

OmniTwin AI is structured as a decoupled, modern full-stack application:
* **Backend (`/backend`)**: High-performance Python 3 server powered by **FastAPI**, **NumPy**, **SciPy**, **Scikit-Learn**, and **SQLAlchemy**. It handles all physics-based signal processing, ML anomaly detection, RUL Weibull modeling, automated PDF compilation, and real-time WebSocket streaming.
* **Frontend (`/src`)**: Single-Page Application (SPA) built with **React 19**, **TypeScript**, **Vite**, **Three.js (React Three Fiber)**, **Plotly.js**, and the **Web Audio API**.

---

## 2. Backend Files & Programs (`/backend`)

### 1. `backend/main.py` (FastAPI Application & API Gateway)
* **What it does**: The central brain and main entry point of the backend server.
* **Key Responsibilities**:
  * **Server Bootstrap**: Initializes the FastAPI app, sets up CORS middleware, and configures static file routes.
  * **File Upload & Ingestion (`POST /api/upload`)**: Accepts `.mat`, `.csv`, `.json`, and `.parquet` vibration files. Extracts raw drive-end (`DE`) and fan-end (`FE`) accelerometer arrays.
  * **Feature Extraction & Signal Processing**: Executes Fast Fourier Transform (FFT) and Hilbert Envelope Demodulation to calculate physical features: RMS, Kurtosis, Peak-to-Peak, Crest Factor, Skewness, and High-Frequency Energy Ratio.
  * **Machine Learning & Anomaly Scoring**: Applies Isolation Forest and statistical distance models to compute anomaly percentage and condition status (`Healthy`, `Warning`, `Fault`).
  * **Explainable AI (SHAP)**: Computes feature importance contributions showing which metric triggered the anomaly.
  * **RUL Prognostics (`compute_rul_and_prognostics`)**: Computes the Health Index ($0-100\%$), assigns ISO 10816-3 severity zones, fits Weibull hazard rate models to project RUL hours, 90% confidence bounds, and 10-step degradation trajectories.
  * **PDF Report Compilation (`GET /api/reports/pdf/{id}`)**: Uses ReportLab to generate official engineering dossiers with vector graphs, ISO matrix tables, and maintenance sign-off blocks.
  * **Work Order API Routes (`/api/work-orders`)**: CRUD endpoints for creating, listing, and updating prescriptive maintenance orders.
  * **Comparative Analysis Endpoint (`POST /api/analysis/compare`)**: Computes side-by-side metric differences and percentage divergences between any two datasets.

---

### 2. `backend/models.py` (SQLAlchemy Database Schema)
* **What it does**: Defines the relational database tables using SQLAlchemy ORM.
* **Key Models**:
  * **`DatasetModel`**: Represents an uploaded file (filename, upload timestamp, file size, status).
  * **`BearingFeatureModel`**: Stores extracted vibration metrics (RMS, Kurtosis, Crest Factor, Shannon Entropy), anomaly scores, SHAP JSON attributions, and RUL prognostic columns (`health_index`, `estimated_rul_hours`, `iso_severity_zone`, `rul_confidence_lower`, `rul_confidence_upper`, `trajectory_json`).
  * **`WorkOrderModel`**: Stores prescriptive maintenance work orders (`work_order_id`, `analysis_id`, `machine_tag`, `title`, `description`, `priority`, `status`, `assigned_to`, `estimated_downtime_hours`, `created_at`, `completed_at`).

---

### 3. `backend/database.py` (Database Connection & Session Engine)
* **What it does**: Configures the SQLite database engine and session management.
* **Key Functions**:
  * `engine`: SQLAlchemy engine connected to `sqlite:///./omnitwin.db`.
  * `SessionLocal`: Session factory configured with `autocommit=False, autoflush=False`.
  * `get_db()`: Dependency injection generator that yields a database session per HTTP request and guarantees clean closure.
  * `init_db()`: Automatically creates tables if they do not already exist on startup.

---

### 4. `backend/crud.py` (Database Query & Mutation Layer)
* **What it does**: Encapsulates all Create, Read, Update, and Delete operations for the database.
* **Key Functions**:
  * `save_analysis_record()`: Unpacks analysis payloads and persists feature records into SQLite.
  * `get_all_analyses()`: Retrieves historical analyses ordered by timestamp for the anomaly history log.
  * `get_analysis_by_id()`: Fetches a single analysis record with its unpacked RUL prognostics JSON.
  * `create_work_order()`: Inserts a new maintenance work order into the database.
  * `get_all_work_orders()`: Lists all work orders sorted by creation date.
  * `update_work_order_status()`: Updates order status (`PENDING` $\to$ `IN_PROGRESS` $\to$ `COMPLETED` / `CANCELLED`).

---

### 5. `backend/live_stream.py` (WebSocket Real-Time Simulation Engine)
* **What it does**: Powers the real-time WebSocket stream (`ws://.../ws/live-stream`).
* **Key Responsibilities**:
  * **Telemetry Synthesizer**: Generates 10 Hz telemetry packets containing live motor RPM, DE/FE vibration waveforms, FFT frequency spectrums, health index, and RUL countdown.
  * **Dynamic Scenario Engine**: Seamlessly transitions between 4 simulated machine operating states:
    1. `nominal`: Normal smooth Gaussian vibration baseline.
    2. `inner_race`: Sharp periodic BPFI shock impulses with shaft modulation.
    3. `outer_race`: Periodic BPFO impact ringing.
    4. `high_load`: High RMS friction and broadband mechanical noise.
  * **WebSocket Manager**: Broadcasts packets to all connected browser clients with sequence frame counters and timestamps.

---

### 6. `backend/test_verification.py` (Automated Test Suite)
* **What it does**: Comprehensive unit and integration test runner.
* **Key Tests**:
  * Verifies RUL Prognostics calculation logic and Weibull curve math.
  * Verifies Work Order creation, listing, and status transitions.
  * Verifies Multi-Dataset comparative benchmark divergence calculations.

---

### 7. `backend/generated/` (Persistent Output Directory)
* **What it does**: Server-managed directory holding generated artifacts:
  * `generated/reports/`: Compiled PDF inspection dossiers.
  * `generated/plots/`: High-resolution Matplotlib/Plotly vector figures.
  * `generated/history.json`: Fast-access diagnostic cache.

---

## 3. Frontend Files & Programs (`/src`)

### 1. Core Application Bootstrap
* **`src/main.tsx`**: Entry point that mounts the React application to the DOM, wrapped in global providers.
* **`src/App.tsx`**: Sets up React Router 7 with route-level `React.lazy()` code splitting and `<Suspense>` loaders.

---

### 2. State & Data Providers (`/src/context`)
* **`AnalysisContext.tsx`**: Global store for active uploaded datasets, current analysis metrics, and diagnostic records.
* **`LiveStreamContext.tsx`**: Manages the live WebSocket connection, telemetry frame buffers, frequency spectrum arrays, and simulation scenario switcher.
* **`ThemeContext.tsx`**: Manages global Dark / Light theme toggling and persists preferences in `localStorage`.

---

### 3. 3D Digital Twin Engine (`/src/components/DigitalTwin`)
* **`Scene.jsx`**: Configures the Three.js 3D viewport, camera perspective, lighting (key, fill, ambient), environment HDRI presets, and OrbitControls.
* **`Bearing.jsx`**: Procedural 3D mesh generator that renders the outer ring, ball cage, individual ball bearings, and inner raceway. Supports **axial exploded view offsets** and **pulsating defect hotspot toruses** with hover HUDs.
* **`BearingInfo.jsx`**: Clean diagnostic HUD card showing bearing status, health index bar, RMS vibration, and excess Kurtosis.

---

### 4. Interactive Charts & Modals (`/src/components/charts` & `cards`)
* **`AcousticPlayer.tsx`**: Web Audio API player that synthesizes physical bearing vibration acoustics with selectable Biquad filters and live canvas EQ visualizer.
* **`WorkOrderModal.tsx`**: Modal for creating, assigning, and tracking prescriptive maintenance work orders.
* **`ComparativeAnalysisModal.tsx`**: Modal for side-by-side multi-dataset benchmark comparison with delta divergence indicators.
* **`LiveOscilloscope.tsx`**: High-speed real-time time-series vibration oscilloscope.
* **`LiveSpectrumAnalyzer.tsx`**: Multi-band FFT frequency spectrum analyzer.
* **`DatasetValidator.jsx`**: Client-side schema and data integrity validator for raw file uploads.

---

### 5. Application Pages (`/src/pages`)
* **`Dashboard.tsx` (`/dashboard`)**: Executive control room with radar gauge, metric cards, and live oscilloscope.
* **`Analysis.tsx` (`/analysis`)**: Deep diagnostic page with ISO zones, RUL timeline, SHAP XAI attributions, and sonification audio player.
* **`DigitalTwin.tsx` (`/digital-twin`)**: Dedicated 3D simulation stage with exploded view disassembly and scroll-down telemetry cards.
* **`Upload.tsx` (`/upload`)**: Drag-and-drop file ingestion portal and pipeline status tracker.
* **`Reports.tsx` (`/reports`)**: Executive summary dossiers, Section 4 PDF exporter, and work order management.
* **`AnomalyHistory.tsx` (`/anomalies`)**: Historical anomaly database and comparative benchmark launcher.
* **`Users.tsx` (`/users`)**: Role-based access control and operator profiles.
* **`Settings.tsx` (`/settings`)**: 3D rendering preferences, notification thresholds, and theme settings.
* **`HelpSupport.tsx` (`/help`)**: Interactive knowledgebase and vibration analysis math guide.
* **`Login.tsx` (`/login`)**: User authentication and session management.

---

### 6. Stylesheets (`/src/styles`)
* **`dashboard.css`**: Comprehensive design system containing CSS variables, dark/light theme tokens, card styles, and animations.
* **`upload.css`**: Dropzone, file upload pipeline, and badge styling.
* **`index.css`**: Typography, scrollbars, and global resets.
