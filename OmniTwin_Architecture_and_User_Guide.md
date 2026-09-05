# OmniTwin AI — Comprehensive System Manual & Architectural Blueprint

---

## 1. Executive Summary: What is OmniTwin AI?

**OmniTwin AI** is an enterprise-grade **Industrial Predictive Maintenance (PdM) & 3D Digital Twin Platform**. 

In heavy industry (power plants, manufacturing factories, mining facilities, aviation), rotating equipment like electric motors, turbines, and pumps rely on high-precision mechanical **bearings**. When a bearing fails unexpectedly, the entire production line halts — costing companies tens of thousands of dollars per hour in unplanned downtime and hazardous equipment damage.

OmniTwin AI continuously listens to physical vibration and rotational speed signals, applies advanced **Signal Processing & Artificial Intelligence**, visualizes the physical machine in an interactive **3D Digital Twin**, predicts when the bearing will fail (**Remaining Useful Life / RUL**), and automatically dispatches actionable maintenance work orders before a catastrophic failure occurs.

---

## 2. Plain-English Dictionary of Technical Terms

| Term | Technical Name | Plain-English Meaning & Industrial Significance |
| :--- | :--- | :--- |
| **RPM** | Revolutions Per Minute | The rotational speed of the motor shaft. Standard motors run at speeds like 1,772 or 1,797 RPM (~30 full rotations every second). Changing RPM changes the vibration frequencies of mechanical components. |
| **RMS Vibration** | Root Mean Square Vibration ($g$) | The average total vibration energy of the machine measured in gravitational force units ($g$). A healthy bearing typically has low RMS ($< 0.1g$). High RMS ($> 0.25g$) means severe shaking, imbalance, or loose components. |
| **Kurtosis** *(often heard as "Curtis")* | Statistical 4th Central Moment | Measures the **"peakedness" or sharpness of vibration impacts**. <br>• **Gaussian/Healthy baseline**: Kurtosis is $\approx 3.0$ (smooth, continuous hum).<br>• **Spalling/Defects**: When a ball bearing strikes a microscopic crack on a raceway, it produces violent, sharp shocks, causing Kurtosis to spike to $5.0 - 15.0+$. It is the earliest warning indicator of metal fatigue. |
| **Crest Factor** | Peak-to-RMS Ratio | The ratio between the extreme peak spike of vibration and the baseline average. High crest factor indicates isolated sharp mechanical impacts (like a chipped bearing ball or cracked gear tooth). |
| **BPFI** | Ball Pass Frequency Inner Ring | The exact characteristic frequency (in Hz) generated whenever balls roll over a defect on the inner raceway attached to the spinning shaft. |
| **BPFO** | Ball Pass Frequency Outer Ring | The characteristic frequency (in Hz) generated when balls roll over a defect on the stationary outer raceway. |
| **RUL** | Remaining Useful Life | The predicted time (in operating hours or days) until the bearing reaches critical degradation and must be replaced or lubricated to avoid machine seizure. |
| **ISO 10816-3** | Vibration Severity Standard | International engineering standard that categorizes machinery condition into 4 zones:<br>• **Zone A (Green)**: Newly commissioned / pristine condition.<br>• **Zone B (Blue)**: Acceptable for long-term unrestricted operation.<br>• **Zone C (Amber)**: Warning / restricted operation — plan maintenance.<br>• **Zone D (Red)**: Critical danger — immediate shutdown required. |
| **SHAP / XAI** | Explainable Artificial Intelligence | Rather than treating AI as a "black box", SHAP mathematically proves *which specific vibration features* (e.g. 62% Kurtosis spike, 23% High-Frequency Energy) caused the AI to trigger a fault diagnosis. |
| **Digital Twin** | Cyber-Physical 3D Model | A real-time 3D interactive virtual replica of the physical bearing and motor that mirrors the real machine's exact operational state, rotational speed, and physical defect hotspots. |
| **Sonification** | Acoustic Vibration Listening | Converting ultrasonic high-frequency vibration accelerometer data into audible sound waves so technicians can listen to the internal mechanical health with their own ears. |

---

## 3. What the Frontend Brings to the Table

The frontend is built with **React 19, TypeScript, Three.js (React Three Fiber), Plotly.js, and WebSockets**:
1. **Zero-Latency Telemetry**: Renders real-time live sensor streams via WebSockets without page reloads.
2. **Interactive 3D Spatial Inspection**: Provides hardware-accelerated 3D graphics with orbit controls, exploded view disassembly sliders, and pulsating defect hotspot meshes.
3. **Audible Mechanical Acoustics**: Synthesizes the actual acoustic sound of damaged raceways using the browser's Web Audio API.
4. **Actionable Workflows**: Enables operators to create, track, and dispatch maintenance work orders, run multi-dataset benchmark comparisons, and export executive PDF reports.
5. **Adaptive Industrial Aesthetics**: Seamlessly transitions between a dark cybernetic operations room theme and a high-contrast clean white light mode.

---

## 4. Comprehensive Page-by-Page Breakdown

### 1. Main Dashboard (`/dashboard`)
* **Purpose**: Executive birds-eye view of plant health and overall operational status.
* **Key Components**:
  * **System Status & Live Telemetry Strip**: Displays real-time WebSocket connection state, current RPM, active scenario, and machine health score.
  * **Summary Metric Cards**: Live counters for total analyzed datasets, active anomalies, fleet health index ($0-100\%$), and average RUL.
  * **Multi-Axis Radar Health Gauge**: Compares RMS vibration, Kurtosis, Crest Factor, and High-Frequency Energy against nominal baselines.
  * **Live Oscilloscope & Time-Series Waveforms**: High-speed real-time waveform charting of drive-end and fan-end vibration sensors.
  * **Quick Navigation & Recent Diagnostic Stream**: Instant access to recent anomaly detections and system actions.

---

### 2. Machine Diagnostics & Explainable AI (`/analysis`)
* **Purpose**: Deep-dive physical diagnosis, root-cause attribution, and remaining life prognosis.
* **Key Components**:
  * **ISO 10816-3 Diagnostic Panel**: Evaluates machinery vibration against international industrial thresholds.
  * **Predictive Prognostics & RUL Section**:
    * **Health Index Progress Bar**: Visualizes machine health from $100\%$ (pristine) down to $0\%$ (failure).
    * **Estimated RUL & Operating Days**: Prognostic lifespan countdown.
    * **90% Confidence Interval**: Upper and lower variance bounds using Weibull hazard modeling.
    * **Projected Degradation Trajectory Timeline**: 10-step forward forecast from current time $T_0$ to failure horizon $T + \text{RUL}$.
  * **Acoustic Vibration Sonification**: Built-in Web Audio player to listen to raw audio, 3.2 kHz resonance ringing, or >1.2 kHz high-frequency friction noise.
  * **SHAP Feature Attribution**: Visual breakdown of why the AI made its decision (e.g. "Kurtosis accounted for 64% of anomaly score").
  * **Prescriptive Maintenance Guidance & Work Order Dispatch**: Automated repair suggestions with a button to dispatch an official work order.

---

### 3. 3D Digital Twin Simulation (`/digital-twin`)
* **Purpose**: Spatial 3D cyber-physical inspection of the motor and bearing assembly.
* **Key Components**:
  * **Dedicated 3D Viewport**: Full 360-degree interactive Three.js viewport with left-click orbit rotation, right-click panning, and mouse-wheel zoom.
  * **Defect Hotspot Highlighting**: Automatically generates pulsating red/amber 3D defect meshes on the inner or outer raceways when a fault is detected, with on-hover HUD tooltips.
  * **Exploded View Disassembly Slider ($0\% - 100\%$)**: Axially separates the outer ring, cage, rolling balls, and inner raceway along the Z-axis for internal inspection.
  * **3D Viewport Controls Drawer**: Adjusts rotation speed ($0.2\text{x} - 4.0\text{x}$), HDRI lighting atmospheres (City, Warehouse, Sunset, Studio), material color schemes (Electric Cyan, Titanium, Emerald, Ruby, Amber), and ambient particles.
  * **Scroll-Down Telemetry & Sonification Panel**:
    * **Drive End Bearing (DE) Card**: Live status, diagnosed fault, health index bar, RMS, and Kurtosis.
    * **Acoustic Player Center**: Real-time multi-band EQ and vibration audio stream.
    * **Fan End Bearing (FE) Card**: Fan-side bearing health, fault classification, and diagnostic confidence.

---

### 4. Dataset Upload & Ingestion (`/upload`)
* **Purpose**: Uploading raw machine vibration files (`.mat`, `.csv`, `.json`, `.parquet`) for AI feature extraction and analysis.
* **Key Components**:
  * **Interactive Drag-and-Drop Dropzone**: Upload raw vibration datasets.
  * **Client-Side Schema & Integrity Validator**: Instantly verifies column names, sample counts, and numerical validity before sending to the backend.
  * **Processing Pipeline Status Tracker**: Step-by-step visual animation tracking ingestion, FFT signal processing, ML anomaly scoring, and database indexing.

---

### 5. Reports & Audit Dossiers (`/reports`)
* **Purpose**: Generating formal engineering documentation and managing maintenance records.
* **Key Components**:
  * **Executive Summary Dossier**: Highlights operational health, diagnosed failure modes, and ISO classifications.
  * **One-Click Section 4 PDF Exporter**: Calls backend ReportLab engine to generate professional, multi-page PDF maintenance dossiers containing ISO color matrices, vector charts, and degradation trajectories.
  * **Work Order Action Center**: Create, view, and update maintenance work orders (Pending, In Progress, Completed, Cancelled).

---

### 6. Anomaly Analytics & Comparative History (`/anomalies`)
* **Purpose**: Longitudinal trend analysis and historical anomaly benchmarking.
* **Key Components**:
  * **Historical Anomaly Log**: Filterable table of all detected historical vibration anomalies by date, severity, and bearing location.
  * **Multi-Dataset Comparative Benchmark Modal**: Select two datasets (e.g. baseline vs. current) and generate a side-by-side comparison matrix with delta divergence indicators ($\Delta$ RMS, $\Delta$ Kurtosis, $\Delta$ RUL).

---

### 7. User & Access Management (`/users`)
* **Purpose**: Role-Based Access Control (RBAC) for plant managers, diagnostic engineers, and maintenance operators.
* **Key Components**:
  * User profile management, role assignment (Admin, Analyst, Operator), and session logging.

---

### 8. System Settings & Customization (`/settings`)
* **Purpose**: Global platform configuration and visual personalization.
* **Key Components**:
  * 3D rendering preferences, default notification thresholds, API server URLs, and theme persistence (Dark / Light Mode).

---

### 9. Help, FAQ & Engineering Guide (`/help`)
* **Purpose**: Built-in knowledgebase for field technicians.
* **Key Components**:
  * Interactive FAQ accordion and exact mathematical definitions for Kurtosis, Crest Factor, and Fast Fourier Transform (FFT) equations.

---

## 5. What the Backend Does Behind the Scenes

The backend is built with **Python 3, FastAPI, NumPy, SciPy, Scikit-Learn, and SQLAlchemy**:

1. **Signal Processing & Feature Extraction Pipeline**:
   * Reads raw high-frequency accelerometer arrays (12,000 samples per second).
   * Calculates time-domain metrics: **RMS**, **Peak Amplitude**, **Kurtosis**, **Skewness**, **Crest Factor**, and **Shape Factor**.
   * Executes **Fast Fourier Transform (FFT)** and **Hilbert Envelope Demodulation** to isolate BPFI/BPFO resonance frequencies.
2. **Machine Learning Anomaly Detection & Classification**:
   * Runs unsupervised **Isolation Forest** and supervised **Classifier Ensembles** to detect micro-anomalies.
   * Generates **SHAP (SHapley Additive exPlanations)** values to quantify the contribution of each feature to the diagnosis.
3. **Prognostics & Remaining Useful Life (RUL) Engine**:
   * Calculates the **Health Index ($0-100\%$)** and maps telemetry to **ISO 10816-3 zones**.
   * Fits **Weibull hazard rate degradation curves** to compute remaining hours, 90% confidence bounds, and projected degradation trajectory arrays.
4. **Live WebSocket Stream Engine (`/ws/live-stream`)**:
   * Simulates continuous real-time machine telemetry streams (Nominal, Inner Race Fault, Outer Race Fault, High-Load Degradation) broadcast at 10 Hz with live frame sequencing.
5. **Relational Database & Work Order CRUD**:
   * Persists datasets, analysis records, and prescriptive maintenance work orders in SQLite using SQLAlchemy ORM.
6. **Automated PDF Report Generator (`/api/reports/pdf/{id}`)**:
   * Compiles executive engineering dossiers with vector graphs, ISO severity tables, and maintenance sign-off sections into downloadable PDFs using ReportLab.
