import { useEffect, useRef } from "react";
import { useGLTF, Text } from "@react-three/drei";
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
  labelY = -24,
  statusY = -31,
}) {
  const { scene } = useGLTF(model);
  const modelRef = useRef();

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
      }
    });
  }, [scene, statusColor, colorScheme, wireframe, themeConfig]);

  useFrame((state, delta) => {
    if (!modelRef.current) return;

    // Normal bearing rotation scaled by configured speed multiplier
    modelRef.current.rotation.x += delta * speed * 2.0;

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
  });

  const labelTextColor = isLightMode ? "#0f172a" : "#ffffff";
  const labelOutlineColor = isLightMode ? "#ffffff" : "#030712";
  const statusOutlineColor = isLightMode ? "#ffffff" : "#030712";

  return (
    <group position={position}>
      {/* Bearing 3D model */}
      <group ref={modelRef}>
        <primitive object={scene} />
      </group>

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