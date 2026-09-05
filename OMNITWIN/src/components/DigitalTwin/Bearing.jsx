import { useEffect, useRef, useState } from "react";
import { useGLTF, Text, Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";

export default function Bearing({
  model,
  position,
  name,
  status = "Healthy",
  speed = 1.0,
  colorScheme = "electric",
  vibrationIntensity = 1.0,
  wireframe = false,
  isLightMode = false,
  explodedRatio = 0.0,
  faultType = "",
  labelY = -24,
  statusY = -31,
}) {
  const { scene } = useGLTF(model);
  const modelRef = useRef();
  const hotspotRef = useRef();
  const [hovered, setHovered] = useState(false);

  // Status Base Color
  const statusColor =
    status === "Healthy"
      ? "#22c55e"
      : status === "Warning"
      ? "#f59e0b"
      : "#ef4444";

  // Theme Accent Tint for metallic finish
  const themeTintMap = {
    electric: { metalness: 0.7, roughness: 0.3, emissive: status === "Healthy" ? "#065f46" : status === "Warning" ? "#78350f" : "#7f1d1d" },
    emerald: { metalness: 0.6, roughness: 0.35, emissive: status === "Healthy" ? "#047857" : status === "Warning" ? "#b45309" : "#991b1b" },
    amber: { metalness: 0.75, roughness: 0.25, emissive: status === "Healthy" ? "#15803d" : status === "Warning" ? "#d97706" : "#b91c1c" },
    crimson: { metalness: 0.8, roughness: 0.2, emissive: status === "Healthy" ? "#166534" : status === "Warning" ? "#9a3412" : "#991b1b" },
    titanium: { metalness: 0.9, roughness: 0.15, emissive: "#000000" },
  };

  const themeConfig = themeTintMap[colorScheme] || themeTintMap.electric;

  useEffect(() => {
    let index = 0;
    scene.traverse((child) => {
      if (child.isMesh && child.material) {
        child.material = child.material.clone();
        child.material.color.set(statusColor);
        child.material.metalness = themeConfig.metalness;
        child.material.roughness = themeConfig.roughness;
        child.material.wireframe = Boolean(wireframe);
        if (child.material.emissive) {
          child.material.emissive.set(themeConfig.emissive);
          child.material.emissiveIntensity = 0.25;
        }

        // Store original base local position if not stored
        if (!child.userData.origZ) {
          child.userData.origZ = child.position.z;
          child.userData.origX = child.position.x;
          child.userData.meshIndex = index++;
        }
      }
    });
  }, [scene, statusColor, colorScheme, wireframe, themeConfig]);

  useFrame((state, delta) => {
    if (!modelRef.current) return;

    // Normal bearing rotation scaled by configured speed multiplier
    modelRef.current.rotation.x += delta * speed * 2.0;

    // Apply Exploded View axial offsets to individual sub-meshes
    scene.traverse((child) => {
      if (child.isMesh && child.userData.origZ !== undefined) {
        const offsetMultiplier = (child.userData.meshIndex % 3) - 1; // -1, 0, 1
        child.position.z = child.userData.origZ + offsetMultiplier * (explodedRatio * 18.0);
      }
    });

    // Fault vibration oscillation scaled by vibration intensity
    if (status === "Fault") {
      modelRef.current.position.y =
        Math.sin(state.clock.elapsedTime * 32) * (0.65 * vibrationIntensity);
      modelRef.current.position.z =
        Math.cos(state.clock.elapsedTime * 24) * (0.25 * vibrationIntensity);
    } else if (status === "Warning") {
      modelRef.current.position.y =
        Math.sin(state.clock.elapsedTime * 16) * (0.25 * vibrationIntensity);
      modelRef.current.position.z = 0;
    } else {
      modelRef.current.position.y = 0;
      modelRef.current.position.z = 0;
    }

    // Pulsate Defect Hotspot
    if (hotspotRef.current && (status === "Fault" || status === "Warning")) {
      const pulse = 1.0 + Math.sin(state.clock.elapsedTime * 6.0) * 0.15;
      hotspotRef.current.scale.set(pulse, pulse, pulse);
    }
  });

  const labelTextColor = isLightMode ? "#0f172a" : "#ffffff";
  const labelOutlineColor = isLightMode ? "#ffffff" : "#030712";
  const statusOutlineColor = isLightMode ? "#ffffff" : "#030712";

  // Simulated thermal surface temperature based on condition
  const surfaceTemp = status === "Fault" ? "74.8°C (High)" : status === "Warning" ? "56.2°C (Elevated)" : "38.5°C (Nominal)";

  return (
    <group
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Bearing 3D model */}
      <group ref={modelRef}>
        <primitive object={scene} />

        {/* Dynamic Defect Hotspot Glow Mesh for Fault & Warning modes */}
        {(status === "Fault" || status === "Warning") && (
          <group ref={hotspotRef} position={[0, 0, 0]}>
            {/* Glowing defect torus aura encircling the inner/outer raceway */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[14.5, 1.2, 16, 32]} />
              <meshStandardMaterial
                color={statusColor}
                emissive={statusColor}
                emissiveIntensity={status === "Fault" ? 2.5 : 1.4}
                transparent
                opacity={status === "Fault" ? 0.75 : 0.5}
                wireframe={wireframe}
              />
            </mesh>
          </group>
        )}
      </group>

      {/* On-Hover 3D Spatial Telemetry HUD Tag */}
      {hovered && (
        <Html position={[0, 18, 0]} center distanceFactor={180}>
          <div
            style={{
              padding: "8px 12px",
              borderRadius: "8px",
              background: "rgba(15, 23, 42, 0.92)",
              border: `1px solid ${statusColor}`,
              boxShadow: `0 0 16px ${statusColor}50`,
              color: "#f8fafc",
              fontSize: "11px",
              whiteSpace: "nowrap",
              pointerEvents: "none",
              backdropFilter: "blur(8px)",
            }}
          >
            <div style={{ fontWeight: 800, color: statusColor, marginBottom: "2px" }}>
              {name} · {status}
            </div>
            <div style={{ color: "#94a3b8", fontSize: "10px" }}>
              Surface Temp: <strong style={{ color: "#f8fafc" }}>{surfaceTemp}</strong>
            </div>
            <div style={{ color: "#94a3b8", fontSize: "10px" }}>
              Defect: <strong style={{ color: "#f8fafc" }}>{faultType || (status === "Healthy" ? "Nominal" : "Raceway Fatigue")}</strong>
            </div>
            {explodedRatio > 0 && (
              <div style={{ color: "#38bdf8", fontSize: "9.5px", marginTop: "2px" }}>
                Exploded View: {(explodedRatio * 100).toFixed(0)}%
              </div>
            )}
          </div>
        </Html>
      )}

      {/* Bearing name label */}
      <Text
        position={[0, labelY, 0]}
        fontSize={4.8}
        color={labelTextColor}
        anchorX="center"
        anchorY="middle"
        outlineWidth={isLightMode ? 0.45 : 0.35}
        outlineColor={labelOutlineColor}
      >
        {name}
      </Text>

      {/* Status indicator label */}
      <Text
        position={[0, statusY, 0]}
        fontSize={3.8}
        color={statusColor}
        anchorX="center"
        anchorY="middle"
        outlineWidth={isLightMode ? 0.4 : 0.3}
        outlineColor={statusOutlineColor}
      >
        {status.toUpperCase()}
      </Text>
    </group>
  );
}