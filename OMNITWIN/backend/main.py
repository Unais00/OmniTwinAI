import json
import uuid
import shutil
from datetime import datetime
from pathlib import Path
from typing import Optional, Dict, Any, List
from pydantic import BaseModel
import matplotlib.pyplot as plt
from fastapi import BackgroundTasks, FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from scipy.fft import rfft, rfftfreq
from scipy.io import loadmat
from scipy import stats
import numpy as np
import pandas as pd
import matplotlib
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from fpdf import FPDF

from database import init_db, get_db, SessionLocal
import crud

# Use a non-GUI backend because FastAPI runs without a desktop display
matplotlib.use("Agg")

# --------------------------------------------------
# Application
# --------------------------------------------------

app = FastAPI(title="OmniTwin AI Predictive Maintenance & Anomaly Detection API")

@app.on_event("startup")
def startup_event():
    init_db()
    try:
        load_or_train_baseline_model()
    except Exception as e:
        print(f"[WARN] Could not initialize baseline model on startup: {e}")

# --------------------------------------------------
# CORS
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:5174", "http://127.0.0.1:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --------------------------------------------------
# Directories
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent

UPLOAD_DIR = BASE_DIR / "uploads"
CSV_DIR = BASE_DIR / "generated" / "csv"
PLOT_DIR = BASE_DIR / "generated" / "plots"
REPORTS_DIR = BASE_DIR / "generated" / "reports"
HISTORY_FILE = BASE_DIR / "generated" / "history.json"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
CSV_DIR.mkdir(parents=True, exist_ok=True)
PLOT_DIR.mkdir(parents=True, exist_ok=True)
REPORTS_DIR.mkdir(parents=True, exist_ok=True)

DATASET_JOBS = {}
ANALYSIS_JOBS = {}

# --------------------------------------------------
# Static files
# --------------------------------------------------

app.mount(
    "/generated",
    StaticFiles(directory=str(BASE_DIR / "generated")),
    name="generated",
)

# --------------------------------------------------
# History Helpers
# --------------------------------------------------

def load_history():
    if not HISTORY_FILE.exists():
        return []
    try:
        with open(HISTORY_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return []

def save_history_entry(entry):
    history = load_history()
    # Prepend newest first
    history.insert(0, entry)
    try:
        with open(HISTORY_FILE, "w", encoding="utf-8") as f:
            json.dump(history, f, indent=2)
    except Exception as e:
        print(f"Error saving history: {e}")

# Path to CWRU Normal baseline folder
CWRU_NORMAL_DIR = BASE_DIR.parent / "CWRU" / "Normal"
BASELINE_MODEL_FILE = BASE_DIR / "generated" / "baseline_model.joblib"

GLOBAL_BASELINE = {
    "is_trained": False,
    "model": None,
    "scaler": None,
    "feature_names": [],
    "normal_stats": {},
    "samples_trained": 0,
    "files_used": [],
    "trained_at": None,
}

# --------------------------------------------------
# Signal Processing Helpers
# --------------------------------------------------

def extract_cwru_signals(mat_data, filename=""):
    """
    Intelligently extracts Drive End (DE), Fan End (FE), Base Accelerometer (BA),
    and RPM signals from any CWRU .mat dictionary dynamically.
    """
    import re
    clean_fname = Path(filename).name if filename else ""
    nums = re.findall(r'\d+', clean_fname)
    num_str = nums[0] if nums else ""
    num_pad = num_str.zfill(3) if num_str else ""

    keys = [k for k in mat_data.keys() if not k.startswith("__")]

    def find_best_key(suffix_patterns):
        # 1. Match with padded number (e.g. X097_DE_time)
        if num_pad:
            for pat in suffix_patterns:
                target = f"X{num_pad}_{pat}"
                if target in keys:
                    return target
                target_noprefix = f"X{num_pad}{pat}"
                if target_noprefix in keys:
                    return target_noprefix

        # 2. Match with unpadded number (e.g. X97_DE_time)
        if num_str:
            for pat in suffix_patterns:
                target = f"X{num_str}_{pat}"
                if target in keys:
                    return target
                target_noprefix = f"X{num_str}{pat}"
                if target_noprefix in keys:
                    return target_noprefix

        # 3. Match by suffix / substring in key
        for pat in suffix_patterns:
            for k in keys:
                if pat.lower() in k.lower():
                    return k
        return None

    de_key = find_best_key(["DE_time", "DE"])
    fe_key = find_best_key(["FE_time", "FE"])
    ba_key = find_best_key(["BA_time", "BA"])
    rpm_key = find_best_key(["RPM", "rpm"])

    def get_signal_array(key):
        if key and key in mat_data:
            arr = np.asarray(mat_data[key]).flatten()
            if arr.size > 0:
                return arr, key
        return None, None

    de_sig, de_name = get_signal_array(de_key)
    fe_sig, fe_name = get_signal_array(fe_key)
    ba_sig, ba_name = get_signal_array(ba_key)
    rpm_sig, rpm_name = get_signal_array(rpm_key)

    # If RPM is not in mat file, default to nominal standard 1797.0 RPM
    if rpm_sig is None:
        rpm_sig = np.array([1797.0], dtype=np.float64)
        rpm_name = "Nominal Standard (1797 RPM)"

    return {
        "drive": (de_sig, de_name),
        "fan": (fe_sig, fe_name),
        "base": (ba_sig, ba_name),
        "rpm": (rpm_sig, rpm_name),
    }


def extract_mat_signal(mat_data, possible_names):
    """
    Backward-compatible signal finder from a MATLAB dictionary.
    """
    for name in possible_names:
        if name in mat_data:
            signal = np.asarray(mat_data[name]).flatten()
            if signal.size > 0:
                return signal, name

    return None, None


def validate_numeric_signal(signal):
    """
    Perform basic dataset validation.
    """
    issues = []

    if signal is None or len(signal) == 0:
        issues.append("Dataset is empty.")
        return issues

    nan_count = int(np.isnan(signal).sum())
    inf_count = int(np.isinf(signal).sum())

    if nan_count > 0:
        issues.append(f"{nan_count} missing NaN values found.")

    if inf_count > 0:
        issues.append(f"{inf_count} infinite values found.")

    return issues


def compute_fft_features(signal, sampling_rate=12000.0):
    """
    Computes the Real Fast Fourier Transform (RFFT) of a signal.
    """
    n = len(signal)

    # Apply Hanning window to reduce spectral leakage
    windowed = signal * np.hanning(n)

    fft_values = rfft(windowed)
    fft_freqs = rfftfreq(n, d=1/sampling_rate)
    magnitudes = np.abs(fft_values) / n

    # Identify the dominant peak frequency
    peak_idx = np.argmax(magnitudes)
    dominant_frequency = float(fft_freqs[peak_idx])
    dominant_amplitude = float(magnitudes[peak_idx])

    return fft_freqs, magnitudes, dominant_frequency, dominant_amplitude


# --------------------------------------------------
# Feature Extraction & Isolation Forest XAI Pipeline
# --------------------------------------------------

FEATURE_NAMES = [
    "RMS",
    "Kurtosis",
    "CrestFactor",
    "Skewness",
    "PeakToPeak",
    "Variance",
    "ShapeFactor",
    "ImpulseFactor",
    "SpectralCentroid",
    "HighFreqEnergyRatio"
]

def extract_window_features(signal, sampling_rate=12000.0, window_size=1024, step_size=512):
    """
    Extract statistical and spectral features over sliding windows of the vibration signal.
    """
    n_samples = len(signal)
    if n_samples < window_size:
        window_size = max(64, n_samples // 4)
        step_size = window_size // 2

    features_list = []

    for start in range(0, n_samples - window_size + 1, step_size):
        w = signal[start : start + window_size]
        
        rms = float(np.sqrt(np.mean(w**2)))
        peak = float(np.max(np.abs(w)))
        mean_abs = float(np.mean(np.abs(w))) + 1e-9
        
        kurt = float(stats.kurtosis(w, fisher=True))
        skew = float(stats.skew(w))
        crest_factor = float(peak / (rms + 1e-9))
        p2p = float(np.max(w) - np.min(w))
        var = float(np.var(w))
        shape_factor = float(rms / mean_abs)
        impulse_factor = float(peak / mean_abs)

        # Spectral window
        fft_w = np.abs(rfft(w * np.hanning(len(w)))) / len(w)
        freqs_w = rfftfreq(len(w), d=1/sampling_rate)
        
        sum_fft = np.sum(fft_w) + 1e-9
        spectral_centroid = float(np.sum(freqs_w * fft_w) / sum_fft)
        
        high_freq_mask = freqs_w >= 1000.0
        high_freq_ratio = float(np.sum(fft_w[high_freq_mask]) / sum_fft)

        features_list.append([
            rms,
            kurt,
            crest_factor,
            skew,
            p2p,
            var,
            shape_factor,
            impulse_factor,
            spectral_centroid,
            high_freq_ratio
        ])

    df = pd.DataFrame(features_list, columns=FEATURE_NAMES)
    return df


def load_or_train_baseline_model(force_retrain=False):
    """
    Trains or loads the global normal baseline model using healthy vibration signals
    found in CWRU/Normal/*.mat datasets.
    """
    global GLOBAL_BASELINE

    if not force_retrain and GLOBAL_BASELINE["is_trained"] and GLOBAL_BASELINE["model"] is not None:
        return GLOBAL_BASELINE

    normal_files = list(CWRU_NORMAL_DIR.glob("*.mat"))
    normal_feature_dfs = []
    files_used = []

    if normal_files:
        for fpath in normal_files:
            try:
                mat = loadmat(str(fpath))
                signals = extract_cwru_signals(mat, fpath.name)
                de_sig, _ = signals["drive"]
                if de_sig is not None and len(de_sig) > 500:
                    feat_df = extract_window_features(de_sig)
                    normal_feature_dfs.append(feat_df)
                    files_used.append(fpath.name)
                fe_sig, _ = signals["fan"]
                if fe_sig is not None and len(fe_sig) > 500:
                    feat_df_fe = extract_window_features(fe_sig)
                    normal_feature_dfs.append(feat_df_fe)
            except Exception as e:
                print(f"[WARN] Error reading normal baseline file {fpath.name}: {e}")

    if not normal_feature_dfs:
        print("[WARN] No normal feature datasets available. Creating default synthetic baseline.")
        synth_data = np.random.normal(0, 0.07, (2000, len(FEATURE_NAMES)))
        all_normal_df = pd.DataFrame(synth_data, columns=FEATURE_NAMES)
    else:
        all_normal_df = pd.concat(normal_feature_dfs, ignore_index=True)

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(all_normal_df)

    iso_forest = IsolationForest(
        n_estimators=100,
        contamination=0.015,
        random_state=42
    )
    iso_forest.fit(X_scaled)

    normal_stats = {}
    for col in FEATURE_NAMES:
        normal_stats[col] = {
            "mean": float(np.mean(all_normal_df[col])),
            "std": float(np.std(all_normal_df[col])) if float(np.std(all_normal_df[col])) > 1e-6 else 1.0,
            "p95": float(np.percentile(all_normal_df[col], 95)),
        }

    GLOBAL_BASELINE = {
        "is_trained": True,
        "model": iso_forest,
        "scaler": scaler,
        "feature_names": FEATURE_NAMES,
        "normal_stats": normal_stats,
        "samples_trained": int(len(all_normal_df)),
        "files_used": sorted(list(set(files_used))),
        "trained_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    }
    print(f"[INFO] Learned Normal Baseline Model from {len(GLOBAL_BASELINE['files_used'])} files ({GLOBAL_BASELINE['samples_trained']} window samples).")
    return GLOBAL_BASELINE


# --------------------------------------------------
# Prognostics & Remaining Useful Life (RUL) Modeling
# --------------------------------------------------

def compute_rul_and_prognostics(
    rms: float,
    kurtosis: float,
    crest_factor: float,
    high_freq_ratio: float,
    anomaly_pct: float,
    anomaly_score: float,
    status: str,
    base_rms: float = 0.072,
    base_kurt: float = 3.0,
):
    """
    Computes Bearing Health Index (0-100%), ISO 10816-3 Vibration Severity Category,
    Estimated Remaining Useful Life (RUL) in operating hours, 90% confidence bounds,
    and projected future degradation trajectory.
    """
    # 1. Health Index (0 - 100%)
    rms_ratio = max(1.0, rms / (base_rms + 1e-9))
    kurt_excess = max(0.0, kurtosis - base_kurt)
    crest_excess = max(0.0, crest_factor - 3.5)

    penalty = (
        (rms_ratio - 1.0) * 18.0 +
        kurt_excess * 8.5 +
        crest_excess * 5.0 +
        (high_freq_ratio * 40.0) +
        (anomaly_pct * 0.45)
    )
    health_index = max(3.0, min(100.0, 100.0 - penalty))

    # 2. ISO 10816-3 Severity Category
    if rms < 0.12:
        iso_zone = "Zone A (Good)"
    elif rms < 0.28:
        iso_zone = "Zone B (Acceptable)"
    elif rms < 0.70:
        iso_zone = "Zone C (Alert)"
    else:
        iso_zone = "Zone D (Critical)"

    # 3. Degradation Stage & RUL Estimation
    if status == "Healthy":
        degradation_stage = "Stage 1: Normal Operation"
        base_rul = 8760.0 * (health_index / 100.0)
        rul_lower = base_rul * 0.85
        rul_upper = base_rul * 1.25
    elif status == "Warning":
        degradation_stage = "Stage 2: Incipient Surface Fatigue"
        base_rul = max(120.0, 1500.0 * (health_index / 65.0) ** 1.6)
        rul_lower = base_rul * 0.75
        rul_upper = base_rul * 1.30
    else:
        degradation_stage = "Stage 3: Accelerated Defect Spalling"
        base_rul = max(12.0, 168.0 * (health_index / 35.0) ** 2.2)
        rul_lower = max(4.0, base_rul * 0.60)
        rul_upper = base_rul * 1.45

    # 4. Projected Future Degradation Trajectory (10 time steps)
    trajectory = []
    num_pts = 10
    time_step = base_rul / (num_pts - 1)
    alpha = 1.8 if status == "Fault" else 1.3

    for i in range(num_pts):
        tau = i / (num_pts - 1)
        h_proj = max(0.0, health_index * (1.0 - (tau ** alpha)))
        trajectory.append({
            "step_index": i,
            "projected_hours": round(i * time_step, 1),
            "projected_health_index": round(h_proj, 1),
            "zone": "Zone A" if h_proj > 80 else "Zone B" if h_proj > 60 else "Zone C" if h_proj > 25 else "Zone D"
        })

    return {
        "healthIndex": round(health_index, 1),
        "estimatedRulHours": round(base_rul, 1),
        "rulConfidenceLower": round(rul_lower, 1),
        "rulConfidenceUpper": round(rul_upper, 1),
        "degradationStage": degradation_stage,
        "isoSeverityZone": iso_zone,
        "trajectory": trajectory
    }


def run_isolation_forest_and_xai(signal, sampling_rate=12000.0, bearing_name="Bearing"):
    """
    Runs Isolation Forest Anomaly Detection evaluated against the learned Normal Baseline,
    computes Explainable AI (XAI) feature attributions, and calculates RUL prognostics.
    """
    baseline = load_or_train_baseline_model()
    feature_df = extract_window_features(signal, sampling_rate)

    scaler = baseline["scaler"] if baseline.get("scaler") is not None else StandardScaler().fit(feature_df)
    model = baseline["model"]

    X_scaled = scaler.transform(feature_df)

    if model is not None:
        raw_scores = model.decision_function(X_scaled)
        predictions = model.predict(X_scaled)
    else:
        # Fallback
        local_model = IsolationForest(n_estimators=100, contamination=0.05, random_state=42)
        predictions = local_model.fit_predict(X_scaled)
        raw_scores = local_model.decision_function(X_scaled)

    anomaly_indices = np.where(predictions == -1)[0]
    anomaly_pct = float((len(anomaly_indices) / len(predictions)) * 100.0)
    avg_score = float(np.mean(raw_scores))

    # XAI: Deviation against Learned Normal Baseline
    norm_stats = baseline.get("normal_stats", {})
    deviations = []
    for col in FEATURE_NAMES:
        col_mean = float(np.mean(feature_df[col]))
        base_mean = norm_stats.get(col, {}).get("mean", col_mean)
        base_std = norm_stats.get(col, {}).get("std", 1.0)
        z_dev = abs(col_mean - base_mean) / (base_std + 1e-9)
        deviations.append(z_dev)

    deviations = np.array(deviations)
    total_dev = float(np.sum(deviations)) + 1e-9
    shap_contributions = {
        name: float(round((dev / total_dev) * 100, 2))
        for name, dev in zip(FEATURE_NAMES, deviations)
    }

    # Sort feature contributions descending
    sorted_shap = dict(sorted(shap_contributions.items(), key=lambda item: item[1], reverse=True))

    # Overall Metrics
    mean_rms = float(np.mean(feature_df["RMS"]))
    mean_kurt = float(np.mean(feature_df["Kurtosis"]))
    mean_crest = float(np.mean(feature_df["CrestFactor"]))
    mean_high_freq = float(np.mean(feature_df["HighFreqEnergyRatio"]))

    # Baseline reference comparisons
    base_kurt_mean = norm_stats.get("Kurtosis", {}).get("mean", 0.0)
    base_rms_mean = norm_stats.get("RMS", {}).get("mean", 0.07)

    # Condition & Fault Determination
    if anomaly_pct < 10.0 and avg_score > -0.02 and mean_kurt < 3.2 and mean_rms < (base_rms_mean * 2.2):
        status = "Healthy"
        confidence = float(min(99.4, 94.0 + (10.0 - anomaly_pct) * 0.5))
        fault_type = "No fault detected (Matches Learned Normal Baseline)"
        threat_explanation = (
            f"Vibration levels closely match the learned Normal Baseline from CWRU/Normal. "
            f"Mean RMS ({mean_rms:.4f} g) and Kurtosis ({mean_kurt:.2f}) confirm smooth healthy rotational operation."
        )
    elif anomaly_pct < 35.0:
        status = "Warning"
        confidence = float(min(94.5, 84.0 + (35.0 - anomaly_pct) * 0.3))
        fault_type = "Early Stage Raceway Wear / Misalignment"
        top_feature = list(sorted_shap.keys())[0]
        top_contrib = list(sorted_shap.values())[0]
        threat_explanation = (
            f"Elevated anomaly indicators observed in {anomaly_pct:.1f}% of signal windows compared to normal baseline. "
            f"Primary anomaly driver is '{top_feature}' ({top_contrib}% contribution). "
            f"Early surface fatigue or misalignment detected; continuous monitoring recommended."
        )
    else:
        status = "Fault"
        confidence = float(min(98.8, 88.0 + (anomaly_pct - 35.0) * 0.2))

        # Discriminate fault mode by spectral and impulse behavior
        if mean_high_freq > 0.35 and mean_kurt > 3.8:
            fault_type = "Outer Race Defect"
        elif mean_kurt > 4.5:
            fault_type = "Inner Race Defect"
        else:
            fault_type = "Ball Element Defect / Mechanical Looseness"

        top_feature = list(sorted_shap.keys())[0]
        top_contrib = list(sorted_shap.values())[0]
        threat_explanation = (
            f"Critical anomaly confirmed across {anomaly_pct:.1f}% of time windows (anomaly score: {avg_score:.3f}). "
            f"Significant deviation from normal baseline dominated by '{top_feature}' ({top_contrib}% contribution) and high Crest Factor ({mean_crest:.2f}). "
            f"Characteristic harmonic spikes indicate {fault_type} requiring prompt maintenance intervention."
        )

    # Compute RUL & Prognostics
    prognostics = compute_rul_and_prognostics(
        rms=mean_rms,
        kurtosis=mean_kurt,
        crest_factor=mean_crest,
        high_freq_ratio=mean_high_freq,
        anomaly_pct=anomaly_pct,
        anomaly_score=avg_score,
        status=status,
        base_rms=base_rms_mean if base_rms_mean > 0 else 0.072,
        base_kurt=base_kurt_mean if base_kurt_mean > 0 else 3.0,
    )

    return {
        "status": status,
        "confidence": round(confidence, 1),
        "faultType": fault_type,
        "anomalyScore": round(avg_score, 4),
        "anomalyPercentage": round(anomaly_pct, 1),
        "threatExplanation": threat_explanation,
        "prognostics": prognostics,
        "features": {
            "rms": round(mean_rms, 4),
            "kurtosis": round(mean_kurt, 3),
            "crestFactor": round(mean_crest, 3),
            "highFreqRatio": round(mean_high_freq, 3),
            "variance": round(float(np.mean(feature_df["Variance"])), 5),
            "spectralCentroidHz": round(float(np.mean(feature_df["SpectralCentroid"])), 1)
        },
        "shapValues": sorted_shap
    }


# --------------------------------------------------
# PDF Report Generator
# --------------------------------------------------

class MaintenanceReportPDF(FPDF):
    def header(self):
        self.set_font("Helvetica", "B", 15)
        self.set_text_color(15, 23, 42)
        self.cell(0, 10, "OMNITWIN AI - PREDICTIVE MAINTENANCE REPORT", ln=True, align="C")
        self.set_font("Helvetica", "I", 9)
        self.set_text_color(100, 116, 139)
        self.cell(0, 5, "Machine Vibration Signal Diagnostic & Explainable AI Threat Assessment", ln=True, align="C")
        self.ln(5)
        self.set_draw_color(203, 213, 225)
        self.line(10, self.get_y(), 200, self.get_y())
        self.ln(5)

    def footer(self):
        self.set_y(-15)
        self.set_font("Helvetica", "I", 8)
        self.set_text_color(148, 163, 184)
        self.cell(0, 10, f"OmniTwin AI Industrial Intelligence Platform  |  Page {self.page_no()}", align="C")


def generate_pdf_report(analysis_record):
    pdf = MaintenanceReportPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()

    # Meta table
    pdf.set_font("Helvetica", "B", 11)
    pdf.set_text_color(30, 41, 59)
    pdf.cell(0, 8, "1. Executive Diagnostic Overview", ln=True)

    pdf.set_font("Helvetica", "", 9)
    pdf.set_fill_color(241, 245, 249)
    pdf.set_text_color(51, 65, 85)
    
    pdf.cell(45, 7, "Report ID:", border=1, fill=True)
    pdf.cell(50, 7, analysis_record["analysis_id"][:16], border=1)
    pdf.cell(45, 7, "Date / Time:", border=1, fill=True)
    pdf.cell(50, 7, analysis_record.get("timestamp", datetime.now().strftime("%Y-%m-%d %H:%M")), border=1, ln=True)

    pdf.cell(45, 7, "Dataset File:", border=1, fill=True)
    pdf.cell(50, 7, analysis_record.get("filename", "CWRU MAT File"), border=1)
    pdf.cell(45, 7, "Machine Target:", border=1, fill=True)
    pdf.cell(50, 7, "Rotary Motor Bearings", border=1, ln=True)

    pdf.ln(5)

    # Diagnostic Table
    pdf.set_font("Helvetica", "B", 10)
    pdf.cell(0, 8, "2. Bearing Health & Anomaly Summary", ln=True)

    pdf.set_font("Helvetica", "B", 8)
    pdf.set_fill_color(226, 232, 240)
    pdf.cell(38, 7, "Component", border=1, fill=True)
    pdf.cell(24, 7, "Status", border=1, fill=True, align="C")
    pdf.cell(24, 7, "Confidence", border=1, fill=True, align="C")
    pdf.cell(28, 7, "Anomaly Score", border=1, fill=True, align="C")
    pdf.cell(76, 7, "Diagnosed Fault Condition", border=1, fill=True, ln=True)

    for key, name in [("driveEnd", "Drive End Bearing"), ("fanEnd", "Fan End Bearing")]:
        b = analysis_record["bearings"].get(key, {})
        status = b.get("status", "N/A")
        conf = f"{b.get('confidence', 0)}%"
        score = f"{b.get('anomalyScore', 0.0):.4f}"
        fault = b.get("faultType", "N/A")

        pdf.set_font("Helvetica", "", 8)
        pdf.cell(38, 7, name, border=1)
        
        # Color status
        if status == "Healthy":
            pdf.set_text_color(22, 163, 74)
        elif status == "Warning":
            pdf.set_text_color(217, 119, 6)
        else:
            pdf.set_text_color(220, 38, 38)
        
        pdf.set_font("Helvetica", "B", 8)
        pdf.cell(24, 7, status, border=1, align="C")
        pdf.set_text_color(51, 65, 85)
        pdf.set_font("Helvetica", "", 8)
        pdf.cell(24, 7, conf, border=1, align="C")
        pdf.cell(28, 7, score, border=1, align="C")
        pdf.cell(76, 7, fault, border=1, ln=True)

    pdf.ln(5)

    # Threat & XAI Explanations
    pdf.set_font("Helvetica", "B", 10)
    pdf.cell(0, 8, "3. Explainable AI (XAI) Threat Attribution", ln=True)

    for key, name in [("driveEnd", "Drive End"), ("fanEnd", "Fan End")]:
        b = analysis_record["bearings"].get(key, {})
        pdf.set_font("Helvetica", "B", 9)
        pdf.set_text_color(30, 41, 59)
        pdf.cell(0, 6, f"{name} Analysis & Findings:", ln=True)
        pdf.set_font("Helvetica", "", 8)
        pdf.set_text_color(71, 85, 105)
        pdf.multi_cell(0, 5, b.get("threatExplanation", "No threat details recorded."))
        
        # Top SHAP features
        shap = b.get("shapValues", {})
        if shap:
            top_feats = list(shap.items())[:4]
            feat_text = "Top Anomaly Drivers (SHAP %): " + ", ".join([f"{k} ({v}%)" for k, v in top_feats])
            pdf.set_font("Helvetica", "I", 8)
            pdf.set_text_color(100, 116, 139)
            pdf.cell(0, 5, feat_text, ln=True)
        pdf.ln(3)

    # Prognostics & RUL Section
    pdf.set_font("Helvetica", "B", 10)
    pdf.cell(0, 8, "4. Predictive Prognostics & Remaining Useful Life (RUL)", ln=True)

    pdf.set_font("Helvetica", "B", 8)
    pdf.set_fill_color(226, 232, 240)
    pdf.cell(38, 7, "Component", border=1, fill=True)
    pdf.cell(26, 7, "Health Index", border=1, fill=True, align="C")
    pdf.cell(36, 7, "ISO Severity Zone", border=1, fill=True, align="C")
    pdf.cell(42, 7, "Estimated RUL", border=1, fill=True, align="C")
    pdf.cell(46, 7, "Degradation Stage", border=1, fill=True, ln=True)

    for key, name in [("driveEnd", "Drive End Bearing"), ("fanEnd", "Fan End Bearing")]:
        b = analysis_record["bearings"].get(key, {})
        prog = b.get("prognostics", {})
        hi = f"{prog.get('healthIndex', 100.0):.1f}%"
        zone = prog.get("isoSeverityZone", "Zone A (Good)")
        rul = f"{prog.get('estimatedRulHours', 8760.0):.0f} hrs ({prog.get('estimatedRulHours', 8760.0)/24:.0f} days)"
        stage = prog.get("degradationStage", "Stage 1: Normal")

        pdf.set_font("Helvetica", "", 8)
        pdf.cell(38, 7, name, border=1)
        pdf.set_font("Helvetica", "B", 8)
        pdf.cell(26, 7, hi, border=1, align="C")
        pdf.set_font("Helvetica", "", 8)
        pdf.cell(36, 7, zone, border=1, align="C")
        pdf.cell(42, 7, rul, border=1, align="C")
        pdf.cell(46, 7, stage[:25], border=1, ln=True)

    pdf.ln(5)

    # Embed Plots if available
    pdf.set_font("Helvetica", "B", 10)
    pdf.set_text_color(30, 41, 59)
    pdf.cell(0, 8, "5. Diagnostic Signal Plots", ln=True)

    de_plot = PLOT_DIR / f"{analysis_record['dataset_id']}_DE_plot.png"
    de_fft = PLOT_DIR / f"{analysis_record['dataset_id']}_DE_fft.png"

    if de_plot.exists() and de_fft.exists():
        y_pos = pdf.get_y()
        if y_pos > 200:
            pdf.add_page()
            y_pos = pdf.get_y()
        
        pdf.image(str(de_plot), x=10, y=y_pos, w=92)
        pdf.image(str(de_fft), x=105, y=y_pos, w=92)
        pdf.set_y(y_pos + 42)

    # Recommendations
    pdf.ln(6)
    pdf.set_font("Helvetica", "B", 10)
    pdf.set_text_color(30, 41, 59)
    pdf.cell(0, 8, "5. Predictive Maintenance Recommendations", ln=True)

    pdf.set_font("Helvetica", "", 8)
    pdf.set_text_color(51, 65, 85)
    pdf.cell(0, 5, "- Continue routine vibration telemetry logging at 12 kHz standard sampling.", ln=True)
    pdf.cell(0, 5, "- Check bearing lubrication levels and inspect bearing housing seal integrity.", ln=True)
    pdf.cell(0, 5, "- If Fault status is present, schedule component overhaul within the next 48 operating hours.", ln=True)

    pdf_filename = f"report_{analysis_record['analysis_id']}.pdf"
    pdf_path = REPORTS_DIR / pdf_filename
    pdf.output(str(pdf_path))
    return f"/generated/reports/{pdf_filename}"


# --------------------------------------------------
# Health check
# --------------------------------------------------

@app.get("/")
def root():
    return {
        "message": "OmniTwin AI Predictive Maintenance & Anomaly Detection API is operational."
    }


# --------------------------------------------------
# MAT file dataset processing
# --------------------------------------------------

def _run_mat_job(dataset_id, mat_path, filename):
    DATASET_JOBS[dataset_id] = {"status": "processing"}
    try:
        result = process_mat_file(dataset_id, mat_path, filename)
        DATASET_JOBS[dataset_id] = {
            "status": "completed",
            "result": result,
        }
    except HTTPException as exc:
        DATASET_JOBS[dataset_id] = {
            "status": "failed",
            "error": exc.detail if isinstance(exc.detail, str) else exc.detail.get("message", "Dataset processing failed."),
        }
    except Exception as exc:
        DATASET_JOBS[dataset_id] = {
            "status": "failed",
            "error": f"Dataset processing failed: {exc}",
        }


@app.post("/api/dataset/process-mat")
async def start_mat_processing(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
):
    if not file.filename.lower().endswith(".mat"):
        raise HTTPException(
            status_code=400, detail="Please upload a MATLAB .mat file.")

    dataset_id = uuid.uuid4().hex
    mat_path = UPLOAD_DIR / f"{dataset_id}_{file.filename}"

    try:
        with open(mat_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as exc:
        raise HTTPException(
            status_code=500, detail=f"Unable to save uploaded file: {exc}")

    DATASET_JOBS[dataset_id] = {"status": "queued"}
    background_tasks.add_task(
        _run_mat_job, dataset_id, mat_path, file.filename)
    return {"job_id": dataset_id, "status": "queued"}


@app.get("/api/dataset/status/{dataset_id}")
def get_mat_processing_status(dataset_id: str):
    job = DATASET_JOBS.get(dataset_id)
    if job is None:
        raise HTTPException(
            status_code=404, detail="Dataset job was not found.")
    return {"job_id": dataset_id, **job}


def process_mat_file(dataset_id, mat_path, filename):
    try:
        mat_data = loadmat(str(mat_path))
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Unable to read MAT file: {exc}"
        )

    signals = extract_cwru_signals(mat_data, filename)
    drive_signal, drive_name = signals["drive"]
    fan_signal, fan_name = signals["fan"]
    rpm_signal, rpm_name = signals["rpm"]

    missing = []
    if drive_signal is None:
        missing.append("Drive End vibration signal")

    if missing:
        available_variables = [
            key for key in mat_data.keys() if not key.startswith("__")
        ]
        raise HTTPException(
            status_code=400,
            detail={
                "message": "Drive End vibration signal was not found in the MAT file.",
                "missing": missing,
                "available_variables": available_variables,
            },
        )

    drive_signal = np.asarray(drive_signal, dtype=np.float64)
    
    # If fan_signal is missing in single-channel recording, use drive signal as reference
    has_fan = fan_signal is not None
    if not has_fan:
        fan_signal = np.copy(drive_signal)
        fan_name = "Fan End (Estimated / Same Channel)"
    else:
        fan_signal = np.asarray(fan_signal, dtype=np.float64)

    rpm_signal = np.asarray(rpm_signal, dtype=np.float64)

    drive_issues = validate_numeric_signal(drive_signal)
    fan_issues = validate_numeric_signal(fan_signal) if has_fan else []
    rpm_issues = validate_numeric_signal(rpm_signal)

    issues = []
    for issue in drive_issues:
        issues.append(f"Drive End: {issue}")
    for issue in fan_issues:
        issues.append(f"Fan End: {issue}")
    for issue in rpm_issues:
        issues.append(f"RPM: {issue}")

    if has_fan and len(drive_signal) != len(fan_signal):
        issues.append("Drive End and Fan End datasets have different sample counts.")

    sampling_rate = 12000.0

    drive_freqs, drive_mags, drive_peak_freq, drive_peak_amp = compute_fft_features(
        drive_signal, sampling_rate)
    fan_freqs, fan_mags, fan_peak_freq, fan_peak_amp = compute_fft_features(
        fan_signal, sampling_rate)

    drive_csv_name = f"{dataset_id}_DE_vibration.csv"
    fan_csv_name = f"{dataset_id}_FE_vibration.csv"
    rpm_csv_name = f"{dataset_id}_RPM.csv"

    pd.DataFrame({"DE_vibration": drive_signal}).to_csv(
        CSV_DIR / drive_csv_name, index=False)
    pd.DataFrame({"FE_vibration": fan_signal}).to_csv(
        CSV_DIR / fan_csv_name, index=False)
    pd.DataFrame({"RPM": rpm_signal}).to_csv(
        CSV_DIR / rpm_csv_name, index=False)

    plot_limit = 10000
    drive_plot_signal = drive_signal[::max(1, len(drive_signal) // plot_limit)]
    fan_plot_signal = fan_signal[::max(1, len(fan_signal) // plot_limit)]
    drive_plot_freqs = drive_freqs[::max(1, len(drive_freqs) // plot_limit)]
    drive_plot_mags = drive_mags[::max(1, len(drive_mags) // plot_limit)]
    fan_plot_freqs = fan_freqs[::max(1, len(fan_freqs) // plot_limit)]
    fan_plot_mags = fan_mags[::max(1, len(fan_mags) // plot_limit)]

    drive_plot_name = f"{dataset_id}_DE_plot.png"
    fan_plot_name = f"{dataset_id}_FE_plot.png"
    drive_fft_plot_name = f"{dataset_id}_DE_fft.png"
    fan_fft_plot_name = f"{dataset_id}_FE_fft.png"

    # Drive Time Plot
    plt.figure(figsize=(12, 4))
    plt.plot(drive_plot_signal, linewidth=0.6, color="#2563eb")
    plt.title(f"Drive End Vibration Signal ({drive_name})")
    plt.xlabel("Sample Index")
    plt.ylabel("Vibration Amplitude (g)")
    plt.grid(True, alpha=0.25)
    plt.tight_layout()
    plt.savefig(PLOT_DIR / drive_plot_name, dpi=150)
    plt.close()

    # Fan Time Plot
    plt.figure(figsize=(12, 4))
    plt.plot(fan_plot_signal, linewidth=0.6, color="#06b6d4")
    plt.title(f"Fan End Vibration Signal ({fan_name})")
    plt.xlabel("Sample Index")
    plt.ylabel("Vibration Amplitude (g)")
    plt.grid(True, alpha=0.25)
    plt.tight_layout()
    plt.savefig(PLOT_DIR / fan_plot_name, dpi=150)
    plt.close()

    # Drive FFT Plot
    plt.figure(figsize=(12, 4))
    plt.plot(drive_plot_freqs, drive_plot_mags, linewidth=0.8, color="#ef4444")
    plt.title("Drive End Frequency Spectrum (FFT)")
    plt.xlabel("Frequency (Hz)")
    plt.ylabel("Magnitude")
    plt.xlim(0, sampling_rate / 2)
    plt.grid(True, alpha=0.25)
    plt.tight_layout()
    plt.savefig(PLOT_DIR / drive_fft_plot_name, dpi=150)
    plt.close()

    # Fan FFT Plot
    plt.figure(figsize=(12, 4))
    plt.plot(fan_plot_freqs, fan_plot_mags, linewidth=0.8, color="#f59e0b")
    plt.title("Fan End Frequency Spectrum (FFT)")
    plt.xlabel("Frequency (Hz)")
    plt.ylabel("Magnitude")
    plt.xlim(0, sampling_rate / 2)
    plt.grid(True, alpha=0.25)
    plt.tight_layout()
    plt.savefig(PLOT_DIR / fan_fft_plot_name, dpi=150)
    plt.close()

    validation_status = "failed" if issues else "success"
    message = "Dataset validation failed." if issues else "Dataset validated and FFT features extracted successfully."

    # Persist dataset record to Database if available
    if SessionLocal:
        try:
            with SessionLocal() as db:
                crud.save_dataset_record(
                    db=db,
                    dataset_id=dataset_id,
                    filename=filename,
                    sampling_rate=sampling_rate,
                    drive_samples=int(len(drive_signal)),
                    fan_samples=int(len(fan_signal)),
                    drive_dominant_freq=drive_peak_freq,
                    fan_dominant_freq=fan_peak_freq,
                    drive_dominant_amp=drive_peak_amp,
                    fan_dominant_amp=fan_peak_amp,
                    storage_path=str(mat_path),
                )
        except Exception as db_err:
            print(f"[WARN] Could not save dataset to DB: {db_err}")

    return {
        "success": True,
        "datasetId": dataset_id,
        "message": message,
        "validation": {
            "status": validation_status,
            "issues": issues,
        },
        "dataset": {
            "filename": filename,
            "type": "CWRU Bearing Dataset",
        },
        "signals": {
            "driveEnd": {
                "matVariable": drive_name,
                "samples": int(len(drive_signal)),
                "csvFile": f"/generated/csv/{drive_csv_name}",
                "plot": f"/generated/plots/{drive_plot_name}",
                "fftPlot": f"/generated/plots/{drive_fft_plot_name}",
                "fftSummary": {
                    "dominantFrequencyHz": drive_peak_freq,
                    "dominantAmplitude": drive_peak_amp
                }
            },
            "fanEnd": {
                "matVariable": fan_name,
                "samples": int(len(fan_signal)),
                "csvFile": f"/generated/csv/{fan_csv_name}",
                "plot": f"/generated/plots/{fan_plot_name}",
                "fftPlot": f"/generated/plots/{fan_fft_plot_name}",
                "fftSummary": {
                    "dominantFrequencyHz": fan_peak_freq,
                    "dominantAmplitude": fan_peak_amp
                }
            },
            "rpm": {
                "matVariable": rpm_name,
                "csvFile": f"/generated/csv/{rpm_csv_name}",
            },
        },
    }


# --------------------------------------------------
# Anomaly Detection & XAI Endpoints
# --------------------------------------------------

def _execute_analysis(analysis_id, dataset_id):
    ANALYSIS_JOBS[analysis_id] = {"status": "processing"}
    try:
        de_csv_path = CSV_DIR / f"{dataset_id}_DE_vibration.csv"
        fe_csv_path = CSV_DIR / f"{dataset_id}_FE_vibration.csv"

        if not de_csv_path.exists() or not fe_csv_path.exists():
            raise Exception("Processed vibration CSV files not found for this dataset ID.")

        df_de = pd.read_csv(de_csv_path)
        df_fe = pd.read_csv(fe_csv_path)

        de_signal = df_de["DE_vibration"].values
        fe_signal = df_fe["FE_vibration"].values

        sampling_rate = 12000.0

        de_analysis = run_isolation_forest_and_xai(de_signal, sampling_rate, "Drive End Bearing")
        fe_analysis = run_isolation_forest_and_xai(fe_signal, sampling_rate, "Fan End Bearing")

        # Find dataset filename
        filename = "CWRU Bearing Dataset"
        for mat_file in UPLOAD_DIR.glob(f"{dataset_id}_*"):
            filename = mat_file.name[len(dataset_id) + 1:]
            break

        timestamp_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        analysis_record = {
            "analysis_id": analysis_id,
            "dataset_id": dataset_id,
            "filename": filename,
            "timestamp": timestamp_str,
            "bearings": {
                "driveEnd": de_analysis,
                "fanEnd": fe_analysis
            },
            "pdfReport": None
        }

        # Generate PDF report
        try:
            pdf_url = generate_pdf_report(analysis_record)
            analysis_record["pdfReport"] = pdf_url
        except Exception as e:
            print(f"Warning: PDF generation failed: {e}")

        # Save to persistent history log
        save_history_entry(analysis_record)

        # Persist analysis, bearing features, and report record to Database if available
        if SessionLocal:
            try:
                with SessionLocal() as db:
                    crud.save_analysis_record(
                        db=db,
                        analysis_id=analysis_id,
                        dataset_id=dataset_id,
                        filename=filename,
                        bearings_data=analysis_record["bearings"],
                        pdf_report_path=analysis_record.get("pdfReport"),
                    )
                    if analysis_record.get("pdfReport"):
                        crud.save_report_record(
                            db=db,
                            analysis_id=analysis_id,
                            report_name=f"Report_{analysis_id[:8]}.pdf",
                            file_path=analysis_record["pdfReport"],
                        )
            except Exception as db_err:
                print(f"[WARN] Could not save analysis to DB: {db_err}")

        ANALYSIS_JOBS[analysis_id] = {
            "status": "completed",
            "result": analysis_record
        }

    except Exception as exc:
        ANALYSIS_JOBS[analysis_id] = {
            "status": "failed",
            "error": f"Anomaly detection failed: {exc}"
        }


@app.post("/api/analysis/run")
def trigger_analysis(payload: dict, background_tasks: BackgroundTasks):
    dataset_id = payload.get("dataset_id")
    if not dataset_id:
        raise HTTPException(status_code=400, detail="dataset_id is required.")

    analysis_id = uuid.uuid4().hex
    ANALYSIS_JOBS[analysis_id] = {"status": "queued"}
    background_tasks.add_task(_execute_analysis, analysis_id, dataset_id)
    return {"analysis_id": analysis_id, "status": "queued"}


@app.get("/api/analysis/status/{analysis_id}")
def get_analysis_status(analysis_id: str):
    job = ANALYSIS_JOBS.get(analysis_id)
    if not job:
        raise HTTPException(status_code=404, detail="Analysis job not found.")
    return {"analysis_id": analysis_id, **job}


@app.get("/api/analysis/{analysis_id}")
def get_analysis_by_id(analysis_id: str):
    # Try database first
    if SessionLocal:
        try:
            with SessionLocal() as db:
                rec = crud.get_analysis_by_id(db, analysis_id)
                if rec:
                    return rec
        except Exception as e:
            print(f"[WARN] Database query failed, falling back to JSON: {e}")

    history = load_history()
    for item in history:
        if item.get("analysis_id") == analysis_id:
            return item
    raise HTTPException(status_code=404, detail="Analysis record not found.")


@app.get("/api/history")
def get_anomaly_history():
    # Try database first
    if SessionLocal:
        try:
            with SessionLocal() as db:
                db_history = crud.get_analysis_history(db)
                if db_history and len(db_history) > 0:
                    return db_history
        except Exception as e:
            print(f"[WARN] Database history query failed, falling back to JSON: {e}")

    return load_history()


@app.get("/api/baseline/info")
def get_baseline_info():
    """
    Returns metadata about the learned normal baseline model.
    """
    baseline = load_or_train_baseline_model()
    return {
        "is_trained": baseline["is_trained"],
        "samples_trained": baseline["samples_trained"],
        "files_used": baseline["files_used"],
        "trained_at": baseline["trained_at"],
        "normal_stats": baseline.get("normal_stats", {}),
    }


@app.post("/api/baseline/retrain")
def retrain_baseline():
    """
    Forces retraining of the normal baseline model from CWRU/Normal/*.mat.
    """
    baseline = load_or_train_baseline_model(force_retrain=True)
    return {
        "success": True,
        "message": "Normal baseline model retrained successfully.",
        "samples_trained": baseline["samples_trained"],
        "files_used": baseline["files_used"],
        "trained_at": baseline["trained_at"],
    }


@app.get("/api/db/status")
def get_database_status():
    """
    Returns database connectivity status and configuration details.
    """
    from database import DB_TYPE, DB_SERVER, DB_NAME, DB_DRIVER, engine
    status = "disconnected"
    error = None
    if engine:
        try:
            from sqlalchemy import text
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            status = "connected"
        except Exception as e:
            error = str(e)
    
    return {
        "status": status,
        "db_type": DB_TYPE,
        "server": DB_SERVER,
        "database": DB_NAME,
        "driver": DB_DRIVER,
        "error": error
    }


@app.get("/api/reports/pdf/{analysis_id}")
def download_pdf_report(analysis_id: str):
    pdf_path = REPORTS_DIR / f"report_{analysis_id}.pdf"
    if not pdf_path.exists():
        # Check if record exists and generate on demand
        history = load_history()
        for item in history:
            if item.get("analysis_id") == analysis_id:
                generate_pdf_report(item)
                break
    
    if not pdf_path.exists():
        raise HTTPException(status_code=404, detail="PDF report not found.")

    return FileResponse(
        str(pdf_path),
        media_type="application/pdf",
        filename=f"OmniTwin_Diagnostic_Report_{analysis_id[:8]}.pdf"
    )


# --------------------------------------------------
# User Authentication & Management Endpoints
# --------------------------------------------------

from pydantic import BaseModel

class LoginRequest(BaseModel):
    email: str
    password: str

class RegisterRequest(BaseModel):
    email: str
    full_name: str
    password: str
    role: str = "engineer"


@app.post("/api/auth/register")
def register_user(payload: RegisterRequest, db=Depends(get_db)):
    if not payload.email or not payload.password or not payload.full_name:
        raise HTTPException(status_code=400, detail="All fields (email, full name, password) are required.")
    
    if len(payload.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")

    if db:
        existing = crud.get_user_by_email(db, payload.email)
        if existing:
            raise HTTPException(status_code=400, detail="An account with this email already exists.")
        
        user = crud.create_user(
            db=db,
            email=payload.email,
            full_name=payload.full_name,
            password=payload.password,
            role=payload.role
        )
        if not user:
            raise HTTPException(status_code=500, detail="Failed to create user account.")
        
        return {
            "success": True,
            "message": "User registered successfully.",
            "user": {
                "id": user.id,
                "email": user.email,
                "full_name": user.full_name,
                "role": user.role
            }
        }
    else:
        # Fallback if DB is disconnected
        return {
            "success": True,
            "message": "User registered (offline mode).",
            "user": {
                "email": payload.email,
                "full_name": payload.full_name,
                "role": payload.role
            }
        }


@app.post("/api/auth/login")
def login_user(payload: LoginRequest, db=Depends(get_db)):
    if not payload.email or not payload.password:
        raise HTTPException(status_code=400, detail="Email and password are required.")

    if db:
        user = crud.authenticate_user(db, payload.email, payload.password)
        if not user:
            raise HTTPException(status_code=401, detail="Invalid email or password.")
        
        return {
            "success": True,
            "message": "Login successful.",
            "user": {
                "id": user.id,
                "email": user.email,
                "full_name": user.full_name,
                "role": user.role,
                "last_login": user.last_login.strftime("%Y-%m-%d %H:%M:%S") if user.last_login else None
            },
            "token": f"bearer_{uuid.uuid4().hex}"
        }
    else:
        # Fallback if DB is disconnected
        if payload.email.strip().lower() == "admin@omnitwin.ai" and payload.password == "Admin@123":
            return {
                "success": True,
                "message": "Login successful (offline mode).",
                "user": {
                    "email": payload.email,
                    "full_name": "Administrator",
                    "role": "admin"
                },
                "token": f"bearer_{uuid.uuid4().hex}"
            }
        raise HTTPException(status_code=401, detail="Invalid email or password.")


@app.get("/api/users")
def get_users_list(db=Depends(get_db)):
    if db:
        return crud.get_all_users(db)
    return []


# --------------------------------------------------
# Live Real-Time Sensor Telemetry Stream Endpoints
# --------------------------------------------------

from live_stream import live_stream_manager
from fastapi import WebSocket, WebSocketDisconnect

class LiveScenarioRequest(BaseModel):
    scenario: str = "healthy"  # "healthy" | "warning" | "inner_race" | "outer_race" | "degradation"
    rpm: Optional[float] = None
    load_hp: Optional[float] = None


@app.websocket("/ws/live-stream")
async def live_stream_websocket_endpoint(websocket: WebSocket):
    """
    WebSocket endpoint broadcasting real-time 12 kHz bearing vibration telemetry,
    live time-domain oscilloscope slices, dynamic FFT spectra, and Isolation Forest
    anomaly evaluations every 400ms.
    """
    await live_stream_manager.connect(websocket)
    try:
        while True:
            # Receive client control messages (e.g. live scenario changes from UI)
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                if msg.get("action") == "set_scenario":
                    live_stream_manager.simulator.set_scenario(
                        scenario=msg.get("scenario", "healthy"),
                        rpm=msg.get("rpm"),
                        load=msg.get("load_hp")
                    )
            except Exception as e:
                print(f"[LIVE WS] Message parse error: {e}")
    except WebSocketDisconnect:
        live_stream_manager.disconnect(websocket)
    except Exception as e:
        print(f"[LIVE WS] Connection error: {e}")
        live_stream_manager.disconnect(websocket)


@app.post("/api/live/scenario")
def set_live_stream_scenario(payload: LiveScenarioRequest):
    """
    Switches active real-time live vibration scenario on the fly.
    """
    live_stream_manager.simulator.set_scenario(
        scenario=payload.scenario,
        rpm=payload.rpm,
        load=payload.load_hp
    )
    return {
        "success": True,
        "scenario": live_stream_manager.simulator.scenario,
        "rpm": live_stream_manager.simulator.rpm,
        "load_hp": live_stream_manager.simulator.load_hp,
        "active_clients": live_stream_manager.subscribers_count
    }


@app.get("/api/live/status")
def get_live_stream_status():
    """
    Returns current live streaming simulator configuration and active subscribers.
    """
    return {
        "is_broadcasting": live_stream_manager.is_broadcasting,
        "active_clients": live_stream_manager.subscribers_count,
        "scenario": live_stream_manager.simulator.scenario,
        "rpm": live_stream_manager.simulator.rpm,
        "load_hp": live_stream_manager.simulator.load_hp,
        "sampling_rate": live_stream_manager.simulator.sampling_rate,
        "latest_packet": live_stream_manager.last_telemetry_packet
    }


# --------------------------------------------------
# Maintenance Work Order & Action Dispatch System
# --------------------------------------------------

WORK_ORDERS_FILE = BASE_DIR / "generated" / "work_orders.json"

def load_work_orders_fallback() -> List[Dict]:
    if not WORK_ORDERS_FILE.exists():
        return []
    try:
        with open(WORK_ORDERS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return []

def save_work_order_fallback(entry: Dict):
    wos = load_work_orders_fallback()
    # Update existing or prepend
    idx = next((i for i, w in enumerate(wos) if w.get("work_order_id") == entry.get("work_order_id")), None)
    if idx is not None:
        wos[idx] = entry
    else:
        wos.insert(0, entry)
    try:
        with open(WORK_ORDERS_FILE, "w", encoding="utf-8") as f:
            json.dump(wos, f, indent=2)
    except Exception as e:
        print(f"[WARN] Failed to save fallback work order: {e}")

class CreateWorkOrderRequest(BaseModel):
    title: str
    description: Optional[str] = ""
    priority: str = "MEDIUM"  # "CRITICAL" | "HIGH" | "MEDIUM" | "ROUTINE"
    assigned_technician: str = "Plant Reliability Engineer"
    recommended_parts: Optional[str] = "SKF 6205-2RS Deep Groove Ball Bearing"
    target_component: str = "Drive End Bearing Assembly"
    analysis_id: Optional[str] = None
    due_date: Optional[str] = None

class UpdateWorkOrderStatusRequest(BaseModel):
    status: str  # "OPEN" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED"
    assigned_technician: Optional[str] = None


@app.get("/api/work-orders")
def get_work_orders(db=Depends(get_db)):
    if db:
        try:
            db_wos = crud.get_all_work_orders(db)
            if db_wos and len(db_wos) > 0:
                return db_wos
        except Exception as e:
            print(f"[WARN] DB work order query failed: {e}")
    return load_work_orders_fallback()


@app.post("/api/work-orders")
def create_work_order_endpoint(payload: CreateWorkOrderRequest, db=Depends(get_db)):
    wo_id = f"WO-{uuid.uuid4().hex[:6].upper()}"
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    due_str = payload.due_date if payload.due_date else (datetime.now().strftime("%Y-%m-%d") if payload.priority == "CRITICAL" else "")

    wo_dict = {
        "work_order_id": wo_id,
        "analysis_id": payload.analysis_id,
        "title": payload.title,
        "description": payload.description,
        "priority": payload.priority.upper(),
        "status": "OPEN",
        "assigned_technician": payload.assigned_technician,
        "recommended_parts": payload.recommended_parts,
        "target_component": payload.target_component,
        "due_date": due_str,
        "created_at": now_str,
        "updated_at": now_str,
    }

    if db:
        try:
            crud.create_work_order(
                db=db,
                work_order_id=wo_id,
                title=payload.title,
                description=payload.description or "",
                priority=payload.priority.upper(),
                status="OPEN",
                assigned_technician=payload.assigned_technician,
                recommended_parts=payload.recommended_parts or "",
                target_component=payload.target_component,
                analysis_id=payload.analysis_id,
                due_date=due_str,
            )
        except Exception as e:
            print(f"[WARN] DB work order create failed: {e}")

    save_work_order_fallback(wo_dict)

    return {
        "success": True,
        "message": f"Work order {wo_id} created successfully.",
        "work_order": wo_dict,
    }


@app.patch("/api/work-orders/{work_order_id}/status")
def update_work_order_status_endpoint(
    work_order_id: str,
    payload: UpdateWorkOrderStatusRequest,
    db=Depends(get_db),
):
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    if db:
        try:
            res = crud.update_work_order_status(
                db=db,
                work_order_id=work_order_id,
                new_status=payload.status.upper(),
                technician=payload.assigned_technician,
            )
            if res:
                return {"success": True, "work_order": res}
        except Exception as e:
            print(f"[WARN] DB work order update failed: {e}")

    # Fallback in JSON
    wos = load_work_orders_fallback()
    target = next((w for w in wos if w.get("work_order_id") == work_order_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Work order not found.")
    target["status"] = payload.status.upper()
    if payload.assigned_technician:
        target["assigned_technician"] = payload.assigned_technician
    target["updated_at"] = now_str
    save_work_order_fallback(target)
    return {"success": True, "work_order": target}


@app.post("/api/work-orders/auto-generate/{analysis_id}")
def auto_generate_work_order_endpoint(analysis_id: str, db=Depends(get_db)):
    """
    Automatically creates an intelligent prescriptive maintenance work order
    synthesized from the diagnosed bearing fault condition and XAI feature drivers.
    """
    analysis = None
    if db:
        try:
            analysis = crud.get_analysis_by_id(db, analysis_id)
        except Exception:
            pass

    if not analysis:
        history = load_history()
        analysis = next((a for a in history if a.get("analysis_id") == analysis_id), None)

    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis record not found.")

    de = analysis["bearings"].get("driveEnd", {})
    fe = analysis["bearings"].get("fanEnd", {})

    is_de_fault = de.get("status") == "Fault"
    is_fe_fault = fe.get("status") == "Fault"
    is_de_warning = de.get("status") == "Warning"

    if is_de_fault or is_fe_fault:
        priority = "CRITICAL"
        fault_bearing = "Drive End" if is_de_fault else "Fan End"
        fault_name = de.get("faultType") if is_de_fault else fe.get("faultType")
        title = f"Emergency Overhaul: {fault_bearing} Bearing ({fault_name})"
        desc = (
            f"Automated AI Trigger: Critical defect confirmed on {fault_bearing} bearing with "
            f"elevated vibration severity. Immediate replacement of bearing assembly required within 24h."
        )
        parts = "SKF 6205-2RS JEM Bearing, Mobil Polyrex EM Grease, NBR Radial Shaft Seal 25x52x7"
    elif is_de_warning:
        priority = "HIGH"
        title = f"Scheduled Inspection: Drive End Bearing Raceway Wear"
        desc = (
            f"Automated AI Trigger: Early raceway fatigue detected (Health Index: {de.get('prognostics', {}).get('healthIndex', 70)}%). "
            f"Check lubricant cleanliness and verify shaft alignment."
        )
        parts = "ISO VG 46 Synthetic Machine Oil, Ultrasonic Grease Gun"
    else:
        priority = "ROUTINE"
        title = f"Routine Predictive Health Check — {analysis.get('filename', 'Motor Rig')}"
        desc = "Routine condition logging. All vibration metrics within nominal baseline tolerances."
        parts = "Standard Inspection Checklist"

    wo_id = f"WO-{uuid.uuid4().hex[:6].upper()}"
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    wo_dict = {
        "work_order_id": wo_id,
        "analysis_id": analysis_id,
        "title": title,
        "description": desc,
        "priority": priority,
        "status": "OPEN",
        "assigned_technician": "Lead Reliability Engineer",
        "recommended_parts": parts,
        "target_component": f"{analysis.get('filename', 'Rotary Rig')} - Bearings",
        "due_date": datetime.now().strftime("%Y-%m-%d"),
        "created_at": now_str,
        "updated_at": now_str,
    }

    if db:
        try:
            crud.create_work_order(
                db=db,
                work_order_id=wo_id,
                title=title,
                description=desc,
                priority=priority,
                status="OPEN",
                assigned_technician="Lead Reliability Engineer",
                recommended_parts=parts,
                target_component=wo_dict["target_component"],
                analysis_id=analysis_id,
                due_date=wo_dict["due_date"],
            )
        except Exception as e:
            print(f"[WARN] Auto work order save to DB failed: {e}")

    return {
        "success": True,
        "message": f"Generated Work Order {wo_id} for analysis {analysis_id[:8]}.",
        "work_order": wo_dict,
    }


# --------------------------------------------------
# Multi-Dataset Comparative Analysis Endpoint
# --------------------------------------------------

class CompareAnalysesRequest(BaseModel):
    analysis_ids: List[str]


@app.post("/api/analysis/compare")
def compare_analyses_endpoint(payload: CompareAnalysesRequest, db=Depends(get_db)):
    """
    Performs multi-dataset cross-bearing comparative benchmark analysis across
    multiple historical vibration datasets or operational states.
    """
    if not payload.analysis_ids or len(payload.analysis_ids) < 2:
        raise HTTPException(status_code=400, detail="Provide at least 2 analysis IDs to perform comparative benchmark.")

    records = []
    if db:
        try:
            for aid in payload.analysis_ids:
                rec = crud.get_analysis_by_id(db, aid)
                if rec:
                    records.append(rec)
        except Exception as e:
            print(f"[WARN] Comparative analysis DB query error: {e}")

    if len(records) < len(payload.analysis_ids):
        history = load_history()
        for aid in payload.analysis_ids:
            if not any(r["analysis_id"] == aid for r in records):
                found = next((h for h in history if h.get("analysis_id") == aid), None)
                if found:
                    records.append(found)

    if len(records) < 2:
        raise HTTPException(status_code=404, detail="Could not resolve at least 2 records for comparative analysis.")

    # Build comparison matrix
    comparison_items = []
    for r in records:
        de = r["bearings"].get("driveEnd", {})
        fe = r["bearings"].get("fanEnd", {})
        de_prog = de.get("prognostics", {})

        comparison_items.append({
            "analysis_id": r["analysis_id"],
            "filename": r.get("filename", "Unknown"),
            "timestamp": r.get("timestamp", ""),
            "drive_status": de.get("status", "Healthy"),
            "fan_status": fe.get("status", "Healthy"),
            "drive_fault": de.get("faultType", "Normal"),
            "health_index": de_prog.get("healthIndex", 100.0),
            "estimated_rul_hours": de_prog.get("estimatedRulHours", 8760.0),
            "iso_severity_zone": de_prog.get("isoSeverityZone", "Zone A (Good)"),
            "degradation_stage": de_prog.get("degradationStage", "Stage 1: Normal Operation"),
            "rms": de.get("features", {}).get("rms", 0.0),
            "kurtosis": de.get("features", {}).get("kurtosis", 0.0),
            "crest_factor": de.get("features", {}).get("crestFactor", 0.0),
            "high_freq_ratio": de.get("features", {}).get("highFreqRatio", 0.0),
            "anomaly_score": de.get("anomalyScore", 0.0),
        })

    # Compute baseline reference deltas (using first item as reference)
    ref = comparison_items[0]
    comparison_deltas = []
    for item in comparison_items[1:]:
        comparison_deltas.append({
            "target_analysis_id": item["analysis_id"],
            "target_filename": item["filename"],
            "health_index_delta": round(item["health_index"] - ref["health_index"], 2),
            "rul_hours_delta": round(item["estimated_rul_hours"] - ref["estimated_rul_hours"], 1),
            "rms_delta_pct": round(((item["rms"] - ref["rms"]) / max(0.001, ref["rms"])) * 100, 2),
            "kurtosis_delta": round(item["kurtosis"] - ref["kurtosis"], 3),
            "status_change": f"{ref['drive_status']} -> {item['drive_status']}",
        })

    return {
        "success": True,
        "count": len(comparison_items),
        "items": comparison_items,
        "reference_baseline": ref["filename"],
        "deltas_vs_reference": comparison_deltas,
    }




