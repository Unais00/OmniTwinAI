import Plot from "react-plotly.js";

const VibrationChart = () => {
  return (
    <div className="rounded-2xl border border-slate-700/70 bg-slate-900/80 p-6 shadow-lg">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-white">
          Vibration Rate
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Machine vibration signal
        </p>
      </div>

      <div className="h-[360px] w-full">
        <Plot
          data={[
            {
              x: [],
              y: [],
              type: "scatter",
              mode: "lines",
              name: "Vibration",
            },
          ]}
          layout={{
            autosize: true,
            paper_bgcolor: "rgba(0,0,0,0)",
            plot_bgcolor: "rgba(15,23,42,0.5)",

            margin: {
              l: 55,
              r: 25,
              t: 20,
              b: 55,
            },

            xaxis: {
              title: {
                text: "Time",
                font: {
                  color: "#94a3b8",
                },
              },

              color: "#64748b",

              gridcolor: "rgba(71,85,105,0.25)",

              zerolinecolor: "rgba(71,85,105,0.35)",
            },

            yaxis: {
              title: {
                text: "Vibration",
                font: {
                  color: "#94a3b8",
                },
              },

              color: "#64748b",

              gridcolor: "rgba(71,85,105,0.25)",

              zerolinecolor: "rgba(71,85,105,0.35)",
            },

            annotations: [
              {
                text: "No vibration data available",
                xref: "paper",
                yref: "paper",
                x: 0.5,
                y: 0.5,
                showarrow: false,
                font: {
                  color: "#64748b",
                  size: 15,
                },
              },
            ],
          }}
          config={{
            responsive: true,
            displayModeBar: false,
          }}
          style={{
            width: "100%",
            height: "100%",
          }}
          useResizeHandler
        />
      </div>
    </div>
  );
};

export default VibrationChart;