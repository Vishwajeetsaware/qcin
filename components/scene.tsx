"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, PointMaterial, Points } from "@react-three/drei";
import { useMemo, useRef } from "react";
import type { Group } from "three";

function Field({ count = 1200 }) {
  const ref = useRef<Group>(null);
  const positions = useMemo(() => {
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 4 + Math.random() * 6, t = Math.random() * Math.PI * 2, f = Math.acos(2 * Math.random() - 1);
      p.set([r * Math.sin(f) * Math.cos(t), r * Math.sin(f) * Math.sin(t), r * Math.cos(f)], i * 3);
    }
    return p;
  }, [count]);
  useFrame((s, d) => {
    if (!ref.current) return;
    ref.current.rotation.y += d * 0.03;
    ref.current.rotation.x = s.pointer.y * 0.15;
  });
  return (
    <group ref={ref}>
      <Points positions={positions} stride={3}>
        <PointMaterial transparent color="#5eead4" size={0.025} sizeAttenuation depthWrite={false} opacity={0.7} />
      </Points>
    </group>
  );
}

function Core() {
  const ref = useRef<Group>(null);
  useFrame((s) => {
    if (!ref.current) return;
    ref.current.rotation.y = s.clock.elapsedTime * 0.15 + s.pointer.x * 0.4;
    ref.current.rotation.x = s.pointer.y * 0.3;
  });
  return (
    <group ref={ref}>
      <Float speed={1.4} floatIntensity={1.2}>
        <mesh>
          <icosahedronGeometry args={[1.35, 8]} />
          <MeshDistortMaterial color="#0d9488" emissive="#0b3b5c" roughness={0.15} metalness={0.85} distort={0.28} speed={1.6} />
        </mesh>
        <mesh scale={1.9}>
          <icosahedronGeometry args={[1, 1]} />
          <meshBasicMaterial color="#60a5fa" wireframe transparent opacity={0.18} />
        </mesh>
      </Float>
      {[0, 1, 2].map((i) => (
        <mesh key={i} rotation={[Math.PI / 2 + i * 0.5, i * 0.8, 0]}>
          <torusGeometry args={[2.6 + i * 0.35, 0.006, 8, 160]} />
          <meshBasicMaterial color={i === 1 ? "#34d399" : "#2dd4bf"} transparent opacity={0.45 - i * 0.1} />
        </mesh>
      ))}
    </group>
  );
}

export default function Scene({ className }: { className?: string }) {
  return (
    <div className={className} aria-hidden>
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 6.5], fov: 45 }} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}>
        <ambientLight intensity={0.4} />
        <directionalLight position={[4, 4, 5]} intensity={2.2} color="#a7f3d0" />
        <pointLight position={[-4, -2, 2]} intensity={30} color="#3b82f6" />
        <Core />
        <Field />
      </Canvas>
    </div>
  );
}
