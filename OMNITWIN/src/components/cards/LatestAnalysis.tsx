import {
  FaWaveSquare,
  FaProjectDiagram,
  FaExclamationTriangle,
  FaLightbulb,
} from "react-icons/fa";

const LatestAnalysis = () => {
  return (
    <div className="rounded-2xl border border-slate-700/70 bg-slate-900/80 p-6 shadow-lg">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-white">
          Latest Analysis
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Current analysis pipeline status
        </p>
      </div>

      <div className="space-y-3">

        <div className="flex items-center justify-between rounded-xl bg-slate-950/60 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400">
              <FaWaveSquare />
            </div>

            <span className="text-sm text-slate-300">
              FFT Processing
            </span>
          </div>

          <span className="text-sm text-slate-500">
            --
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-950/60 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10 text-purple-400">
              <FaProjectDiagram />
            </div>

            <span className="text-sm text-slate-300">
              Feature Extraction
            </span>
          </div>

          <span className="text-sm text-slate-500">
            --
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-950/60 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400">
              <FaExclamationTriangle />
            </div>

            <span className="text-sm text-slate-300">
              Anomaly Detection
            </span>
          </div>

          <span className="text-sm text-slate-500">
            --
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-950/60 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
              <FaLightbulb />
            </div>

            <span className="text-sm text-slate-300">
              XAI Explanation
            </span>
          </div>

          <span className="text-sm text-slate-500">
            --
          </span>
        </div>

      </div>
    </div>
  );
};

export default LatestAnalysis;