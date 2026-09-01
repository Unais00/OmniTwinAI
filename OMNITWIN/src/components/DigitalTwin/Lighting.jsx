export default function Lighting() {
  return (
    <>
      <ambientLight intensity={1.2} />

      <directionalLight
        position={[15, 15, 10]}
        intensity={2}
        castShadow
      />

      <directionalLight
        position={[-10, 8, -10]}
        intensity={1}
      />
    </>
  );
}