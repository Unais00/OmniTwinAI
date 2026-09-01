import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { AnalysisProvider } from "./context/AnalysisContext";
import { ThemeProvider } from "./context/ThemeContext";
import "./App.css";
import "./styles/global.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AnalysisProvider>
          <App />
        </AnalysisProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
);