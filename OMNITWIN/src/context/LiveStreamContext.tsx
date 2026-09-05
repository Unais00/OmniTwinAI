import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import type { BearingAnalysis, AnalysisRecord } from "./AnalysisContext";

export type LiveFaultFrequencies = {
  fr: number;
  bpfi: number;
  bpfo: number;
  bsf: number;
  ftf: number;
};

export type LiveOscilloscopeData = {
  time_ms: number[];
  drive_end: number[];
  fan_end: number[];
};

export type LiveFFTSpectrumData = {
  frequencies: number[];
  drive_end: number[];
  fan_end: number[];
  dominant_frequency_de: number;
  dominant_frequency_fe: number;
};

export type LiveTelemetryPacket = {
  type: string;
  seq: number;
  timestamp: string;
  scenario: "healthy" | "warning" | "inner_race" | "outer_race" | "degradation";
  effective_scenario: string;
  rpm: number;
  load_hp: number;
  sampling_rate: number;
  fault_frequencies: LiveFaultFrequencies;
  oscilloscope: LiveOscilloscopeData;
  fft_spectrum: LiveFFTSpectrumData;
  bearings: {
    driveEnd: BearingAnalysis;
    fanEnd: BearingAnalysis;
  };
};

export type LiveScenario = "healthy" | "warning" | "inner_race" | "outer_race" | "degradation";

type LiveStreamContextType = {
  isLiveMode: boolean;
  setIsLiveMode: (val: boolean) => void;
  toggleLiveMode: () => void;
  connectionStatus: "connected" | "connecting" | "disconnected" | "error";
  latestPacket: LiveTelemetryPacket | null;
  historyBuffer: LiveTelemetryPacket[];
  currentScenario: LiveScenario;
  rpm: number;
  loadHp: number;
  setScenario: (scenario: LiveScenario, newRpm?: number, newLoad?: number) => void;
  setRpm: (rpm: number) => void;
  setLoadHp: (load: number) => void;
  reconnect: () => void;
  toAnalysisRecord: (packet?: LiveTelemetryPacket | null) => AnalysisRecord | null;
};

const LiveStreamContext = createContext<LiveStreamContextType | undefined>(undefined);

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const WS_BASE_URL = API_URL.replace(/^http/, "ws");
const LIVE_MODE_KEY = "omnitwin_live_mode_active";

export const LiveStreamProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLiveMode, setIsLiveModeState] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LIVE_MODE_KEY) === "true";
    } catch {
      return false;
    }
  });

  const [connectionStatus, setConnectionStatus] = useState<"connected" | "connecting" | "disconnected" | "error">("disconnected");
  const [latestPacket, setLatestPacket] = useState<LiveTelemetryPacket | null>(null);
  const [historyBuffer, setHistoryBuffer] = useState<LiveTelemetryPacket[]>([]);
  const [currentScenario, setCurrentScenarioState] = useState<LiveScenario>("healthy");
  const [rpm, setRpmState] = useState<number>(1772);
  const [loadHp, setLoadHpState] = useState<number>(3.0);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const isMountedRef = useRef<boolean>(true);

  const setIsLiveMode = (val: boolean) => {
    setIsLiveModeState(val);
    try {
      localStorage.setItem(LIVE_MODE_KEY, String(val));
    } catch (e) {
      console.error(e);
    }
  };

  const toggleLiveMode = () => {
    setIsLiveMode(!isLiveMode);
  };

  const connectWebSocket = useCallback(() => {
    if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
      return;
    }

    setConnectionStatus("connecting");
    const wsUrl = `${WS_BASE_URL}/ws/live-stream`;

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!isMountedRef.current) return;
        setConnectionStatus("connected");
        console.log("[LiveStream] WebSocket connected to", wsUrl);
      };

      ws.onmessage = (event) => {
        if (!isMountedRef.current) return;
        try {
          const packet: LiveTelemetryPacket = JSON.parse(event.data);
          if (packet && packet.type === "LIVE_TELEMETRY_PACKET") {
            setLatestPacket(packet);
            if (packet.scenario) setCurrentScenarioState(packet.scenario);
            if (packet.rpm) setRpmState(packet.rpm);
            if (packet.load_hp !== undefined) setLoadHpState(packet.load_hp);

            setHistoryBuffer((prev) => {
              const updated = [...prev, packet];
              return updated.length > 50 ? updated.slice(updated.length - 50) : updated;
            });
          }
        } catch (err) {
          console.error("[LiveStream] Failed to parse WebSocket packet:", err);
        }
      };

      ws.onerror = (err) => {
        console.warn("[LiveStream] WebSocket error:", err);
        if (isMountedRef.current) {
          setConnectionStatus("error");
        }
      };

      ws.onclose = () => {
        if (!isMountedRef.current) return;
        setConnectionStatus("disconnected");
        wsRef.current = null;

        // Auto reconnect if live mode is enabled
        if (isLiveMode) {
          if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
          reconnectTimeoutRef.current = window.setTimeout(() => {
            if (isMountedRef.current && isLiveMode) {
              connectWebSocket();
            }
          }, 2500);
        }
      };
    } catch (err) {
      console.error("[LiveStream] WebSocket instantiation failed:", err);
      setConnectionStatus("error");
    }
  }, [isLiveMode]);

  // Connect / Disconnect based on live mode
  useEffect(() => {
    isMountedRef.current = true;
    if (isLiveMode) {
      connectWebSocket();
    } else {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setConnectionStatus("disconnected");
    }

    return () => {
      isMountedRef.current = false;
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [isLiveMode, connectWebSocket]);

  const sendWsControl = (action: string, payload: Record<string, any>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify({ action, ...payload }));
      } catch (err) {
        console.error("[LiveStream] Failed to send WS message:", err);
      }
    } else {
      // Fallback to REST API
      fetch(`${API_URL}/api/live/scenario`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).catch((e) => console.warn("Live scenario REST fallback failed:", e));
    }
  };

  const setScenario = (scenario: LiveScenario, newRpm?: number, newLoad?: number) => {
    setCurrentScenarioState(scenario);
    if (newRpm !== undefined) setRpmState(newRpm);
    if (newLoad !== undefined) setLoadHpState(newLoad);
    sendWsControl("set_scenario", {
      scenario,
      rpm: newRpm ?? rpm,
      load_hp: newLoad ?? loadHp,
    });
  };

  const setRpm = (newRpm: number) => {
    setRpmState(newRpm);
    sendWsControl("set_scenario", {
      scenario: currentScenario,
      rpm: newRpm,
      load_hp: loadHp,
    });
  };

  const setLoadHp = (newLoad: number) => {
    setLoadHpState(newLoad);
    sendWsControl("set_scenario", {
      scenario: currentScenario,
      rpm,
      load_hp: newLoad,
    });
  };

  const toAnalysisRecord = (packet?: LiveTelemetryPacket | null): AnalysisRecord | null => {
    const target = packet || latestPacket;
    if (!target) return null;
    return {
      analysis_id: `live_${target.seq}`,
      dataset_id: `live_stream_${target.scenario}`,
      filename: `🔴 LIVE Sensor Stream (12 kHz · ${target.rpm} RPM · ${target.effective_scenario.toUpperCase()})`,
      timestamp: target.timestamp,
      bearings: {
        driveEnd: target.bearings.driveEnd,
        fanEnd: target.bearings.fanEnd,
      },
    };
  };

  return (
    <LiveStreamContext.Provider
      value={{
        isLiveMode,
        setIsLiveMode,
        toggleLiveMode,
        connectionStatus,
        latestPacket,
        historyBuffer,
        currentScenario,
        rpm,
        loadHp,
        setScenario,
        setRpm,
        setLoadHp,
        reconnect: connectWebSocket,
        toAnalysisRecord,
      }}
    >
      {children}
    </LiveStreamContext.Provider>
  );
};

export const useLiveStream = () => {
  const context = useContext(LiveStreamContext);
  if (!context) {
    throw new Error("useLiveStream must be used within a LiveStreamProvider");
  }
  return context;
};
