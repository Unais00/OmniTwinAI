import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { AnalysisProvider } from "./context/AnalysisContext";
import { ThemeProvider } from "./context/ThemeContext";
import { LiveStreamProvider } from "./context/LiveStreamContext";
import "./App.css";
import "./styles/global.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AnalysisProvider>
          <LiveStreamProvider>
            <App />
          </LiveStreamProvider>
        </AnalysisProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
);