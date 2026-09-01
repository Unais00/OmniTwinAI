import scipy.io
import pandas as pd
import os
import sys
import glob
import re
import numpy as np

output_folder = "converted"
os.makedirs(output_folder, exist_ok=True)

def extract_signals_from_mat(mat_path):
    data = scipy.io.loadmat(mat_path)
    clean_fname = os.path.basename(mat_path)
    nums = re.findall(r'\d+', clean_fname)
    num_str = nums[0] if nums else ""
    num_pad = num_str.zfill(3) if num_str else ""

    keys = [k for k in data.keys() if not k.startswith("__")]

    def find_key(suffix_patterns):
        if num_pad:
            for pat in suffix_patterns:
                if f"X{num_pad}_{pat}" in keys:
                    return f"X{num_pad}_{pat}"
                if f"X{num_pad}{pat}" in keys:
                    return f"X{num_pad}{pat}"
        if num_str:
            for pat in suffix_patterns:
                if f"X{num_str}_{pat}" in keys:
                    return f"X{num_str}_{pat}"
                if f"X{num_str}{pat}" in keys:
                    return f"X{num_str}{pat}"
        for pat in suffix_patterns:
            for k in keys:
                if pat.lower() in k.lower():
                    return k
        return None

    de_key = find_key(["DE_time", "DE"])
    fe_key = find_key(["FE_time", "FE"])
    rpm_key = find_key(["RPM", "rpm"])

    de = data[de_key].flatten() if de_key and de_key in data else None
    fe = data[fe_key].flatten() if fe_key and fe_key in data else None
    rpm = data[rpm_key].flatten() if rpm_key and rpm_key in data else np.array([1797.0])

    return de, fe, rpm, de_key, fe_key, rpm_key

# Determine target files
if len(sys.argv) > 1:
    files = [sys.argv[1]]
else:
    files = sorted(glob.glob("Normal/*.mat") + glob.glob("CWRU/Normal/*.mat"))
    if not files:
        files = glob.glob("*.mat")

if not files:
    print("No .mat files found to convert.")
    sys.exit(1)

print(f"Found {len(files)} MAT file(s) to process.")

for fpath in files:
    fname = os.path.splitext(os.path.basename(fpath))[0]
    print(f"\nProcessing {fpath}...")
    de, fe, rpm, de_k, fe_k, rpm_k = extract_signals_from_mat(fpath)

    if de is not None:
        pd.DataFrame({"DE_vibration": de}).to_csv(
            f"{output_folder}/{fname}_drive_end.csv", index=False
        )
        # Also maintain default drive_end.csv for backwards compatibility
        pd.DataFrame({"DE_vibration": de}).to_csv(
            f"{output_folder}/drive_end.csv", index=False
        )
        print(f"  Drive End ({de_k}): {len(de)} samples -> {fname}_drive_end.csv")

    if fe is not None:
        pd.DataFrame({"FE_vibration": fe}).to_csv(
            f"{output_folder}/{fname}_fan_end.csv", index=False
        )
        pd.DataFrame({"FE_vibration": fe}).to_csv(
            f"{output_folder}/fan_end.csv", index=False
        )
        print(f"  Fan End ({fe_k}): {len(fe)} samples -> {fname}_fan_end.csv")

    if rpm is not None:
        pd.DataFrame({"RPM": rpm}).to_csv(
            f"{output_folder}/{fname}_rpm.csv", index=False
        )
        pd.DataFrame({"RPM": rpm}).to_csv(
            f"{output_folder}/rpm.csv", index=False
        )
        print(f"  RPM: {len(rpm)} values -> {fname}_rpm.csv")

print("\nConversion completed successfully!")