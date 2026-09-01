import { OrbitControls } from "@react-three/drei";

export default function Controls() {
  return (
    <OrbitControls
      enablePan
      enableZoom
      enableRotate
    />
  );
}