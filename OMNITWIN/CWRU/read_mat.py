import sys
import os
import glob
import re
import matplotlib.pyplot as plt
from scipy.io import loadmat
import numpy as np

# 1. Determine the .mat file to load
if len(sys.argv) > 1:
    mat_path = sys.argv[1]
else:
    # Default to first available file in Normal/
    normal_files = sorted(glob.glob("Normal/*.mat") + glob.glob("CWRU/Normal/*.mat"))
    mat_path = normal_files[0] if normal_files else "97.mat"

print(f"Loading: {mat_path}")
data = loadmat(mat_path)

# 2. Extract variable dynamically
clean_fname = os.path.basename(mat_path)
nums = re.findall(r'\d+', clean_fname)
num_str = nums[0] if nums else ""
num_pad = num_str.zfill(3) if num_str else ""

keys = [k for k in data.keys() if not k.startswith("__")]

de_key = None
if num_pad and f"X{num_pad}_DE_time" in keys:
    de_key = f"X{num_pad}_DE_time"
elif num_str and f"X{num_str}_DE_time" in keys:
    de_key = f"X{num_str}_DE_time"
else:
    for k in keys:
        if "DE_time" in k or k.endswith("_DE"):
            de_key = k
            break

if not de_key:
    # Pick first 1D numeric array
    for k in keys:
        if isinstance(data[k], np.ndarray) and data[k].size > 100:
            de_key = k
            break

if not de_key:
    raise ValueError(f"No vibration signal variable found in {mat_path}. Available keys: {keys}")

vibration_data = data[de_key].flatten()
print(f"Loaded signal '{de_key}': {len(vibration_data)} samples")

# 3. Plot the first 1,000 data points (approx. 0.08 seconds at 12 kHz)
plt.figure(figsize=(10, 4))
plt.plot(vibration_data[:1000], color="#2563eb", linewidth=0.8)
plt.title(f"CWRU Bearing Data - {clean_fname} ({de_key})")
plt.xlabel("Sample Index")
plt.ylabel("Acceleration (g)")
plt.grid(True, alpha=0.3)
plt.tight_layout()
plt.show()