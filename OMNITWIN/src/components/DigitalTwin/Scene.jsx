import { useState, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Environment, Sparkles } from "@react-three/drei";
import Bearing from "./Bearing";

function getStoredSettings() {
  return {
    rotationSpeed: parseFloat(localStorage.getItem("setting_rotation_speed") || "1.0"),
    enableParticles: localStorage.getItem("setting_particles") !== "false",
    colorScheme: localStorage.getItem("setting_color_scheme") || "electric",
    environment: localStorage.getItem("setting_environment") || "city",
    vibrationIntensity: parseFloat(localStorage.getItem("setting_vibration_intensity") || "1.0"),
    wireframe: localStorage.getItem("setting_wireframe") === "true",
    viewportBg: localStorage.getItem("setting_viewport_bg") || "navy",
  };
}

export default function Scene({
  driveStatus = "Healthy",
  fanStatus = "Healthy",
  driveFaultType = "",
  fanFaultType = "",
  explodedRatio = 0.0,
  rpmSpeed,
}) {
  const [settings, setSettings] = useState(getStoredSettings);
  const [isLightMode, setIsLightMode] = useState(() => localStorage.getItem("omnitwin_theme") === "light");

  const effectiveRotationSpeed =
    typeof rpmSpeed === "number" && !isNaN(rpmSpeed) && rpmSpeed > 0
      ? rpmSpeed
      : settings.rotationSpeed;

  useEffect(() => {
    const handleUpdate = () => {
      setSettings(getStoredSettings());
      setIsLightMode(localStorage.getItem("omnitwin_theme") === "light");
    };

    window.addEventListener("omnitwin_settings_updated", handleUpdate);
    window.addEventListener("omnitwin_theme_changed", handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener("omnitwin_settings_updated", handleUpdate);
      window.removeEventListener("omnitwin_theme_changed", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  // Background color mapping
  const bgMap = {
    navy: isLightMode ? "#f1f5f9" : "#0b1329",
    black: isLightMode ? "#ffffff" : "#030712",
    slate: isLightMode ? "#e2e8f0" : "#0f172a",
    cyber: isLightMode ? "#f5f3ff" : "#05192d",
  };
  const canvasBg = bgMap[settings.viewportBg] || (isLightMode ? "#f8fafc" : "#0b1329");

  // Particle color mapping based on color theme
  const particleColorMap = {
    electric: isLightMode ? "#7c3aed" : "#38bdf8",
    emerald: isLightMode ? "#059669" : "#34d399",
    amber: isLightMode ? "#d97706" : "#fbbf24",
    crimson: isLightMode ? "#dc2626" : "#f87171",
    titanium: isLightMode ? "#8b5cf6" : "#cbd5e1",
  };
  const particleColor = particleColorMap[settings.colorScheme] || (isLightMode ? "#7c3aed" : "#38bdf8");

  return (
    <Canvas
      shadows
      camera={{ position: [0, 150, 270], fov: 38 }}
      style={{ background: canvasBg }}
    >
      <ambientLight intensity={1.5} />
      <directionalLight position={[15, 25, 15]} intensity={2.8} castShadow />
      <directionalLight position={[-15, -10, -10]} intensity={1.2} />

      {/* Dynamic HDRI environment reflection */}
      <Environment preset={settings.environment} />

      {/* Dynamic Ambient Heatmap Particles */}
      {settings.enableParticles && (
        <Sparkles
          count={120}
          scale={[220, 100, 220]}
          size={5}
          speed={0.5 * effectiveRotationSpeed}
          color={particleColor}
          opacity={0.65}
        />
      )}

      {/* Drive End Bearing (left) */}
      <Bearing
        model="/models/DriveEndBearing.glb"
        position={[-50, 0, 0]}
        name="Drive End Bearing"
        status={driveStatus}
        faultType={driveFaultType}
        speed={effectiveRotationSpeed}
        colorScheme={settings.colorScheme}
        vibrationIntensity={settings.vibrationIntensity}
        wireframe={settings.wireframe}
        isLightMode={isLightMode}
        explodedRatio={explodedRatio}
        labelY={-24}
        statusY={-31}
      />

      {/* Fan End Bearing (right) */}
      <Bearing
        model="/models/FanEndBearing.glb"
        position={[50, 0, 0]}
        name="Fan End Bearing"
        status={fanStatus}
        faultType={fanFaultType}
        speed={effectiveRotationSpeed}
        colorScheme={settings.colorScheme}
        vibrationIntensity={settings.vibrationIntensity}
        wireframe={settings.wireframe}
        isLightMode={isLightMode}
        explodedRatio={explodedRatio}
        labelY={-24}
        statusY={-31}
      />

      <OrbitControls
        target={[0, 0, 0]}
        minDistance={70}
        maxDistance={480}
        dampingFactor={0.05}
      />
    </Canvas>
  );
}