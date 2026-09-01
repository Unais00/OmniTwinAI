import { FaFileAlt, FaArrowRight } from "react-icons/fa";

const RecentReports = () => {
  return (
    <div className="rounded-2xl border border-slate-700/70 bg-slate-900/80 p-6 shadow-lg">

      <div className="flex items-center justify-between">

        <div>
          <h2 className="text-lg font-semibold text-white">
            Recent Analysis Reports
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Analysis history and generated reports
          </p>
        </div>

        <button
          type="button"
          className="flex items-center gap-2 text-sm font-medium text-blue-400 transition hover:text-blue-300"
        >
          View All
          <FaArrowRight size={12} />
        </button>

      </div>

      <div className="mt-6 flex min-h-[130px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950/40">

        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-slate-500">
          <FaFileAlt size={20} />
        </div>

        <p className="mt-3 text-sm text-slate-400">
          No analysis reports available
        </p>

        <p className="mt-1 text-xs text-slate-600">
          Reports will appear here after analysis
        </p>

      </div>

    </div>
  );
};

export default RecentReports;