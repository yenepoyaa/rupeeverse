import React, { useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, OrbitControls, Sparkles, Torus, Octahedron } from "@react-three/drei";

function CartoonRupeeVault({ level = 1, hovered }) {
  const coinRef = useRef();
  const ringRef = useRef();

  useFrame((_, delta) => {
    if (coinRef.current) {
      coinRef.current.rotation.y += delta * (hovered ? 2.4 : 0.75);
    }
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * 0.5;
    }
  });

  const coinColor = level >= 3 ? "#fbbf24" : "#f59e0b";

  return (
    <Float speed={2.8} rotationIntensity={0.35} floatIntensity={1.1}>
      <group ref={coinRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[1.55, 1.55, 0.36, 36]} />
          <meshToonMaterial color={coinColor} />
        </mesh>

        <Torus args={[1.56, 0.11, 16, 40]}>
          <meshToonMaterial color="#10b981" />
        </Torus>

        <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1.05, 1.15, 1.05]}>
          <cylinderGeometry args={[1.55, 1.55, 0.36, 36]} />
          <meshBasicMaterial color="#090d16" side={1} />
        </mesh>
      </group>

      <group ref={ringRef}>
        <Octahedron args={[0.24]} position={[2.2, 0.4, 0]}>
          <meshToonMaterial color="#34d399" />
        </Octahedron>
        <Octahedron args={[0.2]} position={[-2.2, -0.4, 0.2]}>
          <meshToonMaterial color="#818cf8" />
        </Octahedron>
      </group>

      <Sparkles count={35} scale={4.5} size={3} speed={0.45} color="#fde68a" />
    </Float>
  );
}

export default function Mascot3D({ level }) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="glass-card"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ padding: "0.75rem", cursor: "grab" }}
    >
      <div style={{ height: "240px", width: "100%", borderRadius: "18px", overflow: "hidden" }}>
        <Canvas camera={{ position: [0, 0, 5.2], fov: 45 }}>
          <ambientLight intensity={1.1} />
          <directionalLight position={[5, 6, 5]} intensity={1.8} />
          <pointLight position={[-4, -3, 3]} intensity={0.8} color="#34d399" />
          <CartoonRupeeVault level={level} hovered={hovered} />
          <OrbitControls enableZoom={false} />
        </Canvas>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.6rem 0.5rem 0.1rem" }}>
        <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#94a3b8" }}>
          3D Wealth Vault {hovered ? "⚡ Turbo Spin" : ""}
        </span>
        <span style={{ fontSize: "0.8rem", fontWeight: 800, color: "#34d399" }}>
          {level >= 3 ? "👑 Gold Tier" : "🌱 Rising Saver"}
        </span>
      </div>
    </div>
  );
}