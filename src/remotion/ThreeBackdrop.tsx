"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

interface ThreeBackdropProps {
  frame: number;
  totalFrames: number;
  sceneIndex: number; // 0..8
}

/**
 * Deterministic Three.js WebGL 3D architectural backdrop driven strictly by Remotion's frame.
 * Creates an obsidian-and-graphite 3D structural grid + subtle floating telemetry particles
 * with smooth cinematic camera orbit per scene.
 */
export const ThreeBackdrop: React.FC<ThreeBackdropProps> = ({
  frame,
  totalFrames,
  sceneIndex,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    points: THREE.Points;
    grid: THREE.GridHelper;
    ring: THREE.LineLoop;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050507, 0.036);

    const camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || 1280) / (container.clientHeight || 720),
      0.1,
      120
    );

    // Subtle 3D architectural floor plane grid
    const grid = new THREE.GridHelper(64, 42, 0x2a2a32, 0x16161b);
    grid.position.y = -4.5;
    scene.add(grid);

    // Deterministic 3D particle lattice (160 subtle graphite/silver points + 18 crimson nodes)
    const count = 180;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random spread
      const seed1 = Math.sin(i * 12.9898) * 43758.5453;
      const seed2 = Math.sin(i * 78.233) * 43758.5453;
      const seed3 = Math.sin(i * 39.425) * 43758.5453;
      const r1 = seed1 - Math.floor(seed1);
      const r2 = seed2 - Math.floor(seed2);
      const r3 = seed3 - Math.floor(seed3);

      positions[i * 3] = (r1 - 0.5) * 34;
      positions[i * 3 + 1] = (r2 - 0.5) * 14;
      positions[i * 3 + 2] = (r3 - 0.5) * 26 - 6;

      const isAccent = i % 15 === 0;
      colors[i * 3] = isAccent ? 0.89 : 0.78;
      colors[i * 3 + 1] = isAccent ? 0.11 : 0.78;
      colors[i * 3 + 2] = isAccent ? 0.21 : 0.84;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.14,
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
    });
    const points = new THREE.Points(geom, mat);
    scene.add(points);

    // Subtle 3D orbital horizon ring
    const ringPts: THREE.Vector3[] = [];
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      ringPts.push(new THREE.Vector3(Math.cos(a) * 12, -2.5, Math.sin(a) * 12 - 6));
    }
    const ringGeom = new THREE.BufferGeometry().setFromPoints(ringPts);
    const ringMat = new THREE.LineBasicMaterial({
      color: 0x2c2c34,
      transparent: true,
      opacity: 0.45,
    });
    const ring = new THREE.LineLoop(ringGeom, ringMat);
    scene.add(ring);

    stateRef.current = { renderer, scene, camera, points, grid, ring };

    const handleResize = () => {
      if (!container || !stateRef.current) return;
      const w = container.clientWidth || 1280;
      const h = container.clientHeight || 720;
      stateRef.current.camera.aspect = w / h;
      stateRef.current.camera.updateProjectionMatrix();
      stateRef.current.renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      geom.dispose();
      mat.dispose();
      ringGeom.dispose();
      ringMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      stateRef.current = null;
    };
  }, []);

  // Deterministic frame-locked render update
  useEffect(() => {
    const s = stateRef.current;
    if (!s) return;

    const progress = totalFrames > 0 ? frame / totalFrames : 0;
    const angle = progress * Math.PI * 0.75 + sceneIndex * 0.18;

    // Smooth camera orbit variations per scene
    const radius = sceneIndex === 3 ? 13.5 : sceneIndex === 8 ? 19.5 : 16;
    const camY = sceneIndex === 1 || sceneIndex === 8 ? 3.8 : 2.6 + Math.sin(progress * Math.PI * 2) * 0.7;

    s.camera.position.x = Math.sin(angle * 0.45) * 3.4;
    s.camera.position.y = camY;
    s.camera.position.z = radius - Math.cos(angle * 0.35) * 1.4;
    s.camera.lookAt(0, -0.5, -5);

    s.points.rotation.y = progress * 0.35;
    s.ring.rotation.y = -progress * 0.4;
    s.grid.position.z = ((frame * 0.015) % 1.52) - 4;

    s.renderer.render(s.scene, s.camera);
  }, [frame, totalFrames, sceneIndex]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 pointer-events-none opacity-80"
      aria-hidden="true"
    />
  );
};
