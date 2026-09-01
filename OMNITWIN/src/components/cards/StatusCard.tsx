import type { ReactNode } from "react";

interface StatusCardProps {
  title: string;
  value?: string;
  subtitle?: string;
  icon: ReactNode;
  iconClassName?: string;
}

const StatusCard = ({
  title,
  value = "--",
  subtitle,
  icon,
  iconClassName = "bg-blue-500/10 text-blue-400",
}: StatusCardProps) => {
  return (
    <div className="rounded-2xl border border-slate-700/70 bg-slate-900/80 p-5 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-slate-600">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-400">{title}</p>

          <h3 className="mt-3 text-2xl font-bold text-white">
            {value}
          </h3>

          {subtitle && (
            <p className="mt-2 text-xs text-slate-500">
              {subtitle}
            </p>
          )}
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconClassName}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
};

export default StatusCard;