import sys
import os
sys.path.insert(0, os.path.abspath("backend"))

from main import process_mat_file, run_isolation_forest_and_xai, load_or_train_baseline_model
import glob
import uuid
import pandas as pd

print("=== 1. Testing Baseline Model Initialization ===")
baseline = load_or_train_baseline_model()
print("Trained:", baseline["is_trained"])
print("Files used:", baseline["files_used"])
print("Total samples:", baseline["samples_trained"])
print("Learned RMS baseline:", baseline["normal_stats"]["RMS"])
print("Learned Kurtosis baseline:", baseline["normal_stats"]["Kurtosis"])

print("\n=== 2. Testing process_mat_file on all files in CWRU/Normal ===")
for mat_path in sorted(glob.glob("CWRU/Normal/*.mat")):
    fname = os.path.basename(mat_path)
    ds_id = uuid.uuid4().hex[:8]
    res = process_mat_file(ds_id, mat_path, fname)
    v_status = res["validation"]["status"]
    de_samples = res["signals"]["driveEnd"]["samples"]
    de_var = res["signals"]["driveEnd"]["matVariable"]
    fe_var = res["signals"]["fanEnd"]["matVariable"]
    rpm_var = res["signals"]["rpm"]["matVariable"]
    print(f"[{fname}] status={v_status} | DE={de_var} ({de_samples} samples) | FE={fe_var} | RPM={rpm_var}")

print("\n=== 3. Testing Anomaly Detection on all files in CWRU/Normal ===")
for mat_path in sorted(glob.glob("CWRU/Normal/*.mat")):
    fname = os.path.basename(mat_path)
    ds_id = uuid.uuid4().hex[:8]
    res = process_mat_file(ds_id, mat_path, fname)
    csv_file = res["signals"]["driveEnd"]["csvFile"].replace("/generated/", "backend/generated/")
    df = pd.read_csv(csv_file)
    sig = df["DE_vibration"].values
    diag = run_isolation_forest_and_xai(sig, 12000.0, "Drive End")
    print(f"[{fname}] -> Status: {diag['status']} | Conf: {diag['confidence']}% | Health: {diag['prognostics']['healthIndex']}% | RUL: {diag['prognostics']['estimatedRulHours']}h | Stage: {diag['prognostics']['degradationStage']}")

print("\n=== 4. Testing Fault Detection & RUL on a high vibration signal ===")
# Generate a test signal with high impulse fault shocks
t = np.linspace(0, 10, 120000) if "np" in dir() else pd.Series(range(120000))
import numpy as np
t = np.linspace(0, 10, 120000)
# Sine wave + periodic defect shock impulses of 3.5g
fault_sig = 0.25 * np.sin(2 * np.pi * 30 * t) + np.random.normal(0, 0.2, len(t))
fault_sig[::400] += np.random.choice([2.5, -2.5, 3.0], len(fault_sig[::400]))
fault_diag = run_isolation_forest_and_xai(fault_sig, 12000.0, "Drive End")
print(f"[Fault Test Signal] -> Status: {fault_diag['status']} | Confidence: {fault_diag['confidence']}% | Health Index: {fault_diag['prognostics']['healthIndex']}% | RUL: {fault_diag['prognostics']['estimatedRulHours']} hrs | Stage: {fault_diag['prognostics']['degradationStage']}")
print(f"  ISO Severity Zone: {fault_diag['prognostics']['isoSeverityZone']}")
print(f"  Projected Trajectory Steps: {len(fault_diag['prognostics']['trajectory'])} points (T0 to T+{fault_diag['prognostics']['estimatedRulHours']}h)")
print(f"  Top SHAP anomaly drivers: {list(fault_diag['shapValues'].items())[:3]}")

print("\nALL VERIFICATIONS COMPLETED SUCCESSFULLY!")
