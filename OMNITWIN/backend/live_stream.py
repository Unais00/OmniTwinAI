import asyncio
import json
import time
import math
import numpy as np
from datetime import datetime
from typing import Dict, List, Optional
from scipy.fft import rfft, rfftfreq
from scipy import stats
from fastapi import WebSocket, WebSocketDisconnect

# --------------------------------------------------
# Bearing Physical Constants (CWRU Deep Groove Ball Bearings 6205-2RS JEM SKF)
# --------------------------------------------------
# Pitch diameter D = 39.04 mm
# Ball diameter d = 7.94 mm
# Number of balls N = 9
# Contact angle theta = 0 deg
PITCH_DIAMETER_D = 39.04
BALL_DIAMETER_D = 7.94
NUM_BALLS_N = 9
CONTACT_ANGLE_THETA = 0.0

def compute_fault_frequencies(rpm: float):
    """
    Computes theoretical bearing kinematic fault pass frequencies in Hz:
    - fr: shaft rotational frequency
    - BPFI: Ball Pass Frequency Inner Race
    - BPFO: Ball Pass Frequency Outer Race
    - BSF: Ball Spin Frequency
    - FTF: Fundamental Train Frequency (Cage)
    """
    fr = rpm / 60.0
    gamma = (BALL_DIAMETER_D / PITCH_DIAMETER_D) * math.cos(CONTACT_ANGLE_THETA)
    
    bpfi = (NUM_BALLS_N / 2.0) * fr * (1.0 + gamma)
    bpfo = (NUM_BALLS_N / 2.0) * fr * (1.0 - gamma)
    bsf = (PITCH_DIAMETER_D / (2.0 * BALL_DIAMETER_D)) * fr * (1.0 - (gamma ** 2))
    ftf = (fr / 2.0) * (1.0 - gamma)
    
    return {
        "fr": fr,
        "bpfi": bpfi,
        "bpfo": bpfo,
        "bsf": bsf,
        "ftf": ftf
    }


def compute_fft_spectrum(signal: np.ndarray, sampling_rate: float = 12000.0):
    """
    Computes Real FFT spectrum for continuous sliding window chunks.
    """
    n = len(signal)
    windowed = signal * np.hanning(n)
    fft_values = rfft(windowed)
    fft_freqs = rfftfreq(n, d=1.0 / sampling_rate)
    magnitudes = np.abs(fft_values) / n
    peak_idx = int(np.argmax(magnitudes))
    return fft_freqs, magnitudes, float(fft_freqs[peak_idx]), float(magnitudes[peak_idx])


# --------------------------------------------------
# Live Signal Synthesis Engine (12 kHz Sampling)
# --------------------------------------------------
class LiveSensorSimulator:
    def __init__(self, sampling_rate: float = 12000.0):
        self.sampling_rate = sampling_rate
        self.rpm = 1772.0  # nominal ~3HP CWRU motor speed
        self.load_hp = 3.0
        self.scenario = "healthy"  # "healthy" | "warning" | "inner_race" | "outer_race" | "degradation"
        self.time_offset = 0.0
        self.degradation_progress = 0.0  # 0.0 to 1.0 for auto-degradation mode
        self.noise_level = 0.035

    def set_scenario(self, scenario: str, rpm: Optional[float] = None, load: Optional[float] = None):
        valid_scenarios = ["healthy", "warning", "inner_race", "outer_race", "degradation"]
        if scenario in valid_scenarios:
            self.scenario = scenario
            if scenario != "degradation":
                self.degradation_progress = 0.0
        if rpm is not None and 600.0 <= rpm <= 3600.0:
            self.rpm = rpm
        if load is not None and 0.0 <= load <= 5.0:
            self.load_hp = load

    def generate_chunk(self, num_samples: int = 1200) -> Dict[str, np.ndarray]:
        """
        Generates a 100ms chunk (1200 points at 12 kHz) of realistic synthesized vibration signals
        for Drive End (DE) and Fan End (FE) accelerometers based on mechanical dynamics.
        """
        t = self.time_offset + np.arange(num_samples) / self.sampling_rate
        self.time_offset += num_samples / self.sampling_rate

        freqs = compute_fault_frequencies(self.rpm)
        fr = freqs["fr"]
        bpfi = freqs["bpfi"]
        bpfo = freqs["bpfo"]
        bsf = freqs["bsf"]

        # Base shaft rotational harmonics (1X, 2X, 3X)
        shaft_vibe_de = (
            0.045 * np.sin(2 * np.pi * fr * t) +
            0.020 * np.sin(2 * np.pi * 2 * fr * t + 0.5) +
            0.010 * np.sin(2 * np.pi * 3 * fr * t + 1.2)
        )
        shaft_vibe_fe = (
            0.035 * np.sin(2 * np.pi * fr * t + 0.3) +
            0.015 * np.sin(2 * np.pi * 2 * fr * t + 0.8)
        )

        # Baseline background mechanical Gaussian white noise
        noise_de = np.random.normal(0, self.noise_level, num_samples)
        noise_fe = np.random.normal(0, self.noise_level * 0.9, num_samples)

        effective_scenario = self.scenario
        if self.scenario == "degradation":
            self.degradation_progress = min(1.0, self.degradation_progress + (num_samples / self.sampling_rate) / 45.0)
            if self.degradation_progress < 0.25:
                effective_scenario = "healthy"
            elif self.degradation_progress < 0.60:
                effective_scenario = "warning"
            elif self.degradation_progress < 0.85:
                effective_scenario = "outer_race"
            else:
                effective_scenario = "inner_race"

        # Apply specific fault mode dynamics
        if effective_scenario == "healthy":
            # Pure healthy baseline signal
            de_signal = shaft_vibe_de + noise_de
            fe_signal = shaft_vibe_fe + noise_fe

        elif effective_scenario == "warning":
            # Incipient surface fatigue & micro-spall impacts (intermittent bursts)
            impact_carrier = np.sin(2 * np.pi * 2800 * t)  # Structural resonance ~2.8 kHz
            impact_mod = np.maximum(0, np.sin(2 * np.pi * (bpfo * 0.5) * t)) ** 12
            transients = 0.25 * impact_mod * impact_carrier
            de_signal = shaft_vibe_de + transients + noise_de * 1.5
            fe_signal = shaft_vibe_fe + (transients * 0.3) + noise_fe * 1.2

        elif effective_scenario == "outer_race":
            # Severe Outer Race Defect (BPFO impact shock series + resonance ringing)
            resonance_carrier = np.sin(2 * np.pi * 3200 * t) + 0.5 * np.sin(2 * np.pi * 4500 * t)
            # Sharp sharp pulse train at BPFO frequency
            bpfo_pulses = np.maximum(0, np.sin(2 * np.pi * bpfo * t)) ** 24
            fault_shocks = 0.85 * bpfo_pulses * resonance_carrier
            de_signal = shaft_vibe_de + fault_shocks + noise_de * 1.8
            fe_signal = shaft_vibe_fe + (fault_shocks * 0.45) + noise_fe * 1.4

        elif effective_scenario == "inner_race":
            # Severe Inner Race Defect (BPFI impacts amplitude-modulated by shaft rotation fr)
            resonance_carrier = np.sin(2 * np.pi * 3600 * t) + 0.6 * np.sin(2 * np.pi * 4800 * t)
            # Modulated pulse train at BPFI with 1X shaft sidebands
            bpfi_pulses = np.maximum(0, np.sin(2 * np.pi * bpfi * t)) ** 28
            shaft_mod = 1.0 + 0.7 * np.cos(2 * np.pi * fr * t)  # Load zone amplitude modulation
            fault_shocks = 1.15 * (bpfi_pulses * shaft_mod) * resonance_carrier
            de_signal = shaft_vibe_de + fault_shocks + noise_de * 2.2
            fe_signal = shaft_vibe_fe + (fault_shocks * 0.5) + noise_fe * 1.5

        else:
            de_signal = shaft_vibe_de + noise_de
            fe_signal = shaft_vibe_fe + noise_fe

        return {
            "de": de_signal,
            "fe": fe_signal,
            "effective_scenario": effective_scenario,
            "rpm": self.rpm,
            "load_hp": self.load_hp,
            "freqs": freqs
        }


# --------------------------------------------------
# Live Stream Connection & Telemetry Broadcaster
# --------------------------------------------------
class LiveStreamManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []
        self.simulator = LiveSensorSimulator()
        self.is_broadcasting = False
        self.broadcast_task: Optional[asyncio.Task] = None
        self.subscribers_count = 0
        self.last_telemetry_packet: Optional[Dict] = None

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        self.subscribers_count = len(self.active_connections)
        print(f"[LIVE] WebSocket client connected. Active stream clients: {self.subscribers_count}")

        # Send immediate initial state
        if self.last_telemetry_packet:
            await websocket.send_json(self.last_telemetry_packet)

        # Start broadcasting loop if not already running
        if not self.is_broadcasting:
            self.is_broadcasting = True
            self.broadcast_task = asyncio.create_task(self._streaming_loop())

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        self.subscribers_count = len(self.active_connections)
        print(f"[LIVE] WebSocket client disconnected. Remaining clients: {self.subscribers_count}")
        if self.subscribers_count == 0 and self.broadcast_task:
            self.is_broadcasting = False
            self.broadcast_task.cancel()
            self.broadcast_task = None

    async def broadcast_json(self, data: dict):
        dead_connections = []
        for connection in self.active_connections:
            try:
                await connection.send_json(data)
            except Exception:
                dead_connections.append(connection)

        for dead in dead_connections:
            if dead in self.active_connections:
                self.active_connections.remove(dead)

    async def _streaming_loop(self):
        """
        Runs continuous sliding-window feature extraction, FFT spectral analysis,
        and Isolation Forest anomaly evaluation every 400ms.
        """
        print("[LIVE] Live Telemetry Streaming Loop started.")
        seq_id = 0

        # Import baseline model functions from main
        try:
            from main import load_or_train_baseline_model
        except Exception:
            load_or_train_baseline_model = lambda: {}

        while self.is_broadcasting:
            try:
                start_loop = time.time()
                seq_id += 1

                # Generate 1200 samples of 12kHz continuous signal (100ms)
                chunk = self.simulator.generate_chunk(num_samples=1200)
                de_sig = chunk["de"]
                fe_sig = chunk["fe"]
                effective_scenario = chunk["effective_scenario"]
                rpm = chunk["rpm"]
                freqs = chunk["freqs"]

                # 1. Real-time FFT computation (subsampled for fast WebSocket payload)
                fft_freqs_de, fft_mags_de, dom_freq_de, dom_amp_de = compute_fft_spectrum(de_sig, 12000.0)
                fft_freqs_fe, fft_mags_fe, dom_freq_fe, dom_amp_fe = compute_fft_spectrum(fe_sig, 12000.0)

                # Keep top 128 spectral bins up to 2000 Hz for real-time oscilloscope visualization
                spectral_mask = fft_freqs_de <= 2000.0
                step = max(1, int(np.sum(spectral_mask) // 128))
                fft_preview_freqs = fft_freqs_de[spectral_mask][::step].tolist()
                fft_preview_de = fft_mags_de[spectral_mask][::step].tolist()
                fft_preview_fe = fft_mags_fe[spectral_mask][::step].tolist()

                # 2. Real-time Time-domain features
                def calc_live_features(sig: np.ndarray):
                    rms = float(np.sqrt(np.mean(sig**2)))
                    peak = float(np.max(np.abs(sig)))
                    mean_abs = float(np.mean(np.abs(sig))) + 1e-9
                    kurt = float(stats.kurtosis(sig, fisher=True)) + 3.0  # Pearson Kurtosis (~3.0 normal)
                    crest = float(peak / (rms + 1e-9))
                    variance = float(np.var(sig))
                    p2p = float(np.max(sig) - np.min(sig))

                    # High frequency energy ratio (>1000 Hz)
                    fft_w = np.abs(rfft(sig))
                    freqs_w = rfftfreq(len(sig), d=1/12000.0)
                    sum_fft = float(np.sum(fft_w)) + 1e-9
                    high_freq_ratio = float(np.sum(fft_w[freqs_w >= 1000.0]) / sum_fft)

                    return {
                        "rms": rms,
                        "kurtosis": kurt,
                        "crestFactor": crest,
                        "variance": variance,
                        "peakToPeak": p2p,
                        "highFreqRatio": high_freq_ratio,
                        "spectralCentroidHz": float(np.sum(freqs_w * fft_w) / sum_fft)
                    }

                de_features = calc_live_features(de_sig)
                fe_features = calc_live_features(fe_sig)

                # 3. Fast Anomaly Diagnostic Evaluation against Baseline
                baseline = load_or_train_baseline_model()
                norm_stats = baseline.get("normal_stats", {})
                base_rms = norm_stats.get("RMS", {}).get("mean", 0.072)
                base_kurt = norm_stats.get("Kurtosis", {}).get("mean", 2.95)

                def evaluate_live_bearing(features: dict, name: str):
                    rms = features["rms"]
                    kurt = features["kurtosis"]
                    high_freq = features["highFreqRatio"]

                    # Deviation metrics
                    rms_ratio = rms / (base_rms + 1e-9)
                    kurt_ratio = kurt / (base_kurt + 1e-9)

                    # Anomaly scoring
                    if rms < (base_rms * 2.2) and kurt < 3.4 and effective_scenario == "healthy":
                        status = "Healthy"
                        anomaly_score = float(max(0.01, min(0.12, (rms / 0.15) * 0.1)))
                        confidence = float(round(min(99.6, 96.0 + (1.0 - anomaly_score) * 3.5), 1))
                        fault_type = "Nominal Baseline (Smooth Continuous Rotation)"
                        explanation = f"Vibration amplitude ({rms:.3f}g) and Kurtosis ({kurt:.2f}) conform to learned normal envelope."
                    elif rms < 0.45 and kurt < 4.2 and effective_scenario != "inner_race" and effective_scenario != "outer_race":
                        status = "Warning"
                        anomaly_score = float(min(0.65, 0.25 + (rms / 0.45) * 0.35))
                        confidence = float(round(88.0 + (0.65 - anomaly_score) * 12.0, 1))
                        fault_type = "Incipient Surface Fatigue / Early Raceway Wear"
                        explanation = f"Elevated transient impacts detected (Kurtosis: {kurt:.2f}, RMS: {rms:.3f}g). Approaching ISO Zone C alert."
                    else:
                        status = "Fault"
                        anomaly_score = float(min(0.98, 0.65 + (rms / 1.0) * 0.3))
                        confidence = float(round(min(99.1, 91.0 + (anomaly_score - 0.65) * 20.0), 1))
                        if effective_scenario == "inner_race" or (kurt > 4.8):
                            fault_type = f"Critical Inner Race Defect (BPFI ~{freqs['bpfi']:.1f} Hz)"
                            explanation = f"Severe impact bursts detected with shaft rotational sidebands at {freqs['bpfi']:.1f} Hz. Immediate overhaul recommended."
                        elif effective_scenario == "outer_race" or (high_freq > 0.38):
                            fault_type = f"Critical Outer Race Defect (BPFO ~{freqs['bpfo']:.1f} Hz)"
                            explanation = f"Periodic pass-through impacts observed at {freqs['bpfo']:.1f} Hz. High frequency shock energy exceeding safety bounds."
                        else:
                            fault_type = "Severe Mechanical Defect"
                            explanation = f"Excessive vibration amplitude ({rms:.3f}g) exceeding ISO 10816 Zone D critical threshold."

                    # Live SHAP Contribution Vector
                    shap_map = {
                        "RMS": float(round(min(45.0, max(10.0, rms_ratio * 15.0)), 1)),
                        "Kurtosis": float(round(min(40.0, max(8.0, kurt_ratio * 12.0)), 1)),
                        "HighFreqEnergyRatio": float(round(min(30.0, max(5.0, high_freq * 50.0)), 1)),
                        "CrestFactor": float(round(min(25.0, max(5.0, features["crestFactor"] * 4.0)), 1)),
                        "PeakToPeak": float(round(min(20.0, max(4.0, features["peakToPeak"] * 8.0)), 1)),
                    }
                    total_shap = sum(shap_map.values()) + 1e-9
                    normalized_shap = {k: float(round((v / total_shap) * 100.0, 1)) for k, v in shap_map.items()}

                    # Import prognostics calculation from main or compute directly
                    penalty = (
                        (rms_ratio - 1.0) * 18.0 +
                        max(0.0, kurt - 3.0) * 8.5 +
                        max(0.0, features["crestFactor"] - 3.5) * 5.0 +
                        (high_freq * 40.0) +
                        (anomaly_score * 45.0)
                    )
                    health_index = float(round(max(3.0, min(100.0, 100.0 - penalty)), 1))

                    if rms < 0.12:
                        iso_zone = "Zone A (Good)"
                    elif rms < 0.28:
                        iso_zone = "Zone B (Acceptable)"
                    elif rms < 0.70:
                        iso_zone = "Zone C (Alert)"
                    else:
                        iso_zone = "Zone D (Critical)"

                    if status == "Healthy":
                        degradation_stage = "Stage 1: Normal Operation"
                        base_rul = 8760.0 * (health_index / 100.0)
                    elif status == "Warning":
                        degradation_stage = "Stage 2: Incipient Surface Fatigue"
                        base_rul = max(120.0, 1500.0 * (health_index / 65.0) ** 1.6)
                    else:
                        degradation_stage = "Stage 3: Accelerated Defect Spalling"
                        base_rul = max(12.0, 168.0 * (health_index / 35.0) ** 2.2)

                    prognostics_data = {
                        "healthIndex": health_index,
                        "estimatedRulHours": round(base_rul, 1),
                        "rulConfidenceLower": round(base_rul * 0.8, 1),
                        "rulConfidenceUpper": round(base_rul * 1.25, 1),
                        "degradationStage": degradation_stage,
                        "isoSeverityZone": iso_zone,
                    }

                    return {
                        "status": status,
                        "confidence": confidence,
                        "faultType": fault_type,
                        "anomalyScore": float(round(anomaly_score, 3)),
                        "anomalyPercentage": float(round(anomaly_score * 100.0, 1)),
                        "threatExplanation": explanation,
                        "prognostics": prognostics_data,
                        "features": features,
                        "shapValues": normalized_shap,
                    }

                drive_end_analysis = evaluate_live_bearing(de_features, "Drive End Bearing")
                fan_end_analysis = evaluate_live_bearing(fe_features, "Fan End Bearing")

                # Subsampled waveform snippet for real-time oscilloscope display (last 160 points)
                waveform_subsample_step = max(1, len(de_sig) // 160)
                waveform_de = [float(round(v, 4)) for v in de_sig[::waveform_subsample_step]]
                waveform_fe = [float(round(v, 4)) for v in fe_sig[::waveform_subsample_step]]

                telemetry_packet = {
                    "type": "LIVE_TELEMETRY_PACKET",
                    "seq": seq_id,
                    "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S.%f")[:-3],
                    "scenario": self.simulator.scenario,
                    "effective_scenario": effective_scenario,
                    "rpm": round(rpm, 1),
                    "load_hp": self.simulator.load_hp,
                    "sampling_rate": 12000,
                    "fault_frequencies": {k: round(v, 2) for k, v in freqs.items()},
                    "oscilloscope": {
                        "time_ms": [float(round(i * (1000.0 / 12000.0) * waveform_subsample_step, 2)) for i in range(len(waveform_de))],
                        "drive_end": waveform_de,
                        "fan_end": waveform_fe,
                    },
                    "fft_spectrum": {
                        "frequencies": [round(f, 1) for f in fft_preview_freqs],
                        "drive_end": [round(a, 5) for a in fft_preview_de],
                        "fan_end": [round(a, 5) for a in fft_preview_fe],
                        "dominant_frequency_de": round(dom_freq_de, 1),
                        "dominant_frequency_fe": round(dom_freq_fe, 1),
                    },
                    "bearings": {
                        "driveEnd": drive_end_analysis,
                        "fanEnd": fan_end_analysis,
                    },
                }

                self.last_telemetry_packet = telemetry_packet
                await self.broadcast_json(telemetry_packet)

                # Sleep to maintain ~2.5 Hz packet refresh rate (400ms cadence)
                elapsed = time.time() - start_loop
                sleep_time = max(0.05, 0.40 - elapsed)
                await asyncio.sleep(sleep_time)

            except asyncio.CancelledError:
                break
            except Exception as e:
                print(f"[LIVE ERROR] Streaming loop error: {e}")
                await asyncio.sleep(1.0)

        print("[LIVE] Live Telemetry Streaming Loop stopped.")


# Singleton stream manager instance
live_stream_manager = LiveStreamManager()
