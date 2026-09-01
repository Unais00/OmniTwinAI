import { useRef, useState } from "react";
import { FaCloudUploadAlt, FaFileCsv } from "react-icons/fa";

const UploadCard = () => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setSelectedFile(file);
  };

  const handleChooseFile = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="rounded-2xl border border-slate-700/70 bg-slate-900/80 p-6 shadow-lg">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-white">
          Upload Vibration Dataset
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Upload a CSV file for machine analysis
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv"
        onChange={handleFileChange}
        className="hidden"
      />

      <div
        onClick={handleChooseFile}
        className="group cursor-pointer rounded-xl border-2 border-dashed border-slate-700 bg-slate-950/50 px-6 py-8 text-center transition hover:border-blue-500/60 hover:bg-blue-500/5"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-500/10 text-blue-400 transition group-hover:bg-blue-500/20">
          <FaCloudUploadAlt size={25} />
        </div>

        <p className="mt-4 text-sm font-medium text-slate-200">
          Drop your CSV file here
        </p>

        <p className="mt-1 text-xs text-slate-500">
          or click to browse
        </p>

        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            handleChooseFile();
          }}
          className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500"
        >
          Choose File
        </button>
      </div>

      {selectedFile && (
        <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-700 bg-slate-950/60 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
              <FaFileCsv />
            </div>

            <div>
              <p className="max-w-[180px] truncate text-sm font-medium text-slate-200">
                {selectedFile.name}
              </p>

              <p className="text-xs text-slate-500">
                CSV file selected
              </p>
            </div>
          </div>

          <button
            type="button"
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-emerald-500"
          >
            Upload
          </button>
        </div>
      )}
    </div>
  );
};

export default UploadCard;