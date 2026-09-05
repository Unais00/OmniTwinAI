import React, { createContext, useContext, useState, useEffect } from "react";

export type PrognosticsData = {
  healthIndex: number;
  estimatedRulHours: number;
  rulConfidenceLower: number;
  rulConfidenceUpper: number;
  degradationStage: string;
  isoSeverityZone: string;
  trajectory?: Array<{
    step_index: number;
    projected_hours: number;
    projected_health_index: number;
    zone: string;
  }>;
};

export type BearingAnalysis = {
  status: "Healthy" | "Warning" | "Fault";
  confidence: number;
  faultType: string;
  anomalyScore: number;
  anomalyPercentage: number;
  threatExplanation: string;
  prognostics?: PrognosticsData;
  features: {
    rms: number;
    kurtosis: number;
    crestFactor: number;
    highFreqRatio: number;
    variance: number;
    spectralCentroidHz: number;
  };
  shapValues: Record<string, number>;
};

export type AnalysisRecord = {
  analysis_id: string;
  dataset_id: string;
  filename: string;
  timestamp: string;
  bearings: {
    driveEnd: BearingAnalysis;
    fanEnd: BearingAnalysis;
  };
  pdfReport?: string | null;
};

/** Lightweight preview stored after dataset validation (before anomaly detection) */
export type DatasetPreview = {
  filename: string;
  datasetId: string;
  signals: {
    driveEnd?: {
      plot: string;          // relative URL e.g. /generated/plots/...
      fftPlot: string;
      samples: number;
      fftSummary: { dominantFrequencyHz: number; dominantAmplitude: number };
    };
    fanEnd?: {
      plot: string;
      fftPlot: string;
      samples: number;
      fftSummary: { dominantFrequencyHz: number; dominantAmplitude: number };
    };
  };
};

type AnalysisContextType = {
  latestAnalysis: AnalysisRecord | null;
  setLatestAnalysis: (analysis: AnalysisRecord) => void;
  clearAnalysis: () => void;
  datasetPreview: DatasetPreview | null;
  setDatasetPreview: (preview: DatasetPreview) => void;
  history: AnalysisRecord[];
  fetchHistory: () => Promise<void>;
  isLoadingHistory: boolean;
};

const AnalysisContext = createContext<AnalysisContextType | undefined>(undefined);

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const STORAGE_KEY = "omnitwin_latest_analysis";
const PREVIEW_KEY = "omnitwin_dataset_preview";

export const AnalysisProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [latestAnalysis, setLatestAnalysisState] = useState<AnalysisRecord | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [datasetPreview, setDatasetPreviewState] = useState<DatasetPreview | null>(() => {
    try {
      const saved = localStorage.getItem(PREVIEW_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [history, setHistory] = useState<AnalysisRecord[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);

  const setLatestAnalysis = (analysis: AnalysisRecord) => {
    setLatestAnalysisState(analysis);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(analysis));
    } catch (err) {
      console.error("Failed to save to localStorage:", err);
    }
  };

  const setDatasetPreview = (preview: DatasetPreview) => {
    setDatasetPreviewState(preview);
    try {
      localStorage.setItem(PREVIEW_KEY, JSON.stringify(preview));
    } catch (err) {
      console.error("Failed to save preview to localStorage:", err);
    }
  };

  const clearAnalysis = () => {
    setLatestAnalysisState(null);
    setDatasetPreviewState(null);
    setHistory([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(PREVIEW_KEY);
    } catch (err) {
      console.error("Failed to clear localStorage:", err);
    }
  };

  const fetchHistory = async () => {
    setIsLoadingHistory(true);
    try {
      const res = await fetch(`${API_URL}/api/history`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data);
      }
    } catch (err) {
      console.error("Failed to fetch anomaly history:", err);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  return (
    <AnalysisContext.Provider
      value={{
        latestAnalysis,
        setLatestAnalysis,
        clearAnalysis,
        datasetPreview,
        setDatasetPreview,
        history,
        fetchHistory,
        isLoadingHistory,
      }}
    >
      {children}
    </AnalysisContext.Provider>
  );
};

export const useAnalysis = () => {
  const context = useContext(AnalysisContext);
  if (!context) {
    throw new Error("useAnalysis must be used within an AnalysisProvider");
  }
  return context;
};
