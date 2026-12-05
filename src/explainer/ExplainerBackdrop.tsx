"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

interface ExplainerBackdropProps {
  frame: number;
  totalFrames: number;
  sceneIndex: number; // 0..7
}

/**
 * Deterministic Three.js WebGL 3D architectural backdrop driven by Remotion frame.
 * Palette: #090909 Black, #171717 Graphite, #BFC2C7 Silver, #D7193F Crimson accents.
 */
export const ExplainerBackdrop: React.FC<ExplainerBackdropProps> = ({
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
    renderer.setSize(container.clientWidth || 1920, container.clientHeight || 1080);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x090909, 0.036);

    const camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || 1920) / (container.clientHeight || 1080),
      0.1,
      120
    );

    const grid = new THREE.GridHelper(64, 42, 0x2a2a2e, 0x171717);
    grid.position.y = -4.5;
    scene.add(grid);

    const count = 180;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 39.425) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      const r3 = s3 - Math.floor(s3);

      positions[i * 3] = (r1 - 0.5) * 34;
      positions[i * 3 + 1] = (r2 - 0.5) * 14;
      positions[i * 3 + 2] = (r3 - 0.5) * 26 - 6;

      // Crimson #D7193F (0.84, 0.10, 0.25) vs Silver #BFC2C7 (0.75, 0.76, 0.78)
      const isCrimson = i % 16 === 0;
      colors[i * 3] = isCrimson ? 0.84 : 0.75;
      colors[i * 3 + 1] = isCrimson ? 0.1 : 0.76;
      colors[i * 3 + 2] = isCrimson ? 0.25 : 0.78;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.13,
      vertexColors: true,
      transparent: true,
      opacity: 0.5,
    });
    const points = new THREE.Points(geom, mat);
    scene.add(points);

    const ringPts: THREE.Vector3[] = [];
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      ringPts.push(new THREE.Vector3(Math.cos(a) * 12, -2.5, Math.sin(a) * 12 - 6));
    }
    const ringGeom = new THREE.BufferGeometry().setFromPoints(ringPts);
    const ringMat = new THREE.LineBasicMaterial({
      color: 0x262626,
      transparent: true,
      opacity: 0.5,
    });
    const ring = new THREE.LineLoop(ringGeom, ringMat);
    scene.add(ring);

    stateRef.current = { renderer, scene, camera, points, grid, ring };

    const handleResize = () => {
      if (!container || !stateRef.current) return;
      const w = container.clientWidth || 1920;
      const h = container.clientHeight || 1080;
      stateRef.current.camera.aspect = w / h;
      stateRef.current.camera.updateProjectionMatrix();
      stateRef.current.renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
      geom.dispose();
      mat.dispose();
      ringGeom.dispose();
      ringMat.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      stateRef.current = null;
    };
  }, []);

  useEffect(() => {
    const st = stateRef.current;
    if (!st) return;

    const t = frame / Math.max(1, totalFrames);
    const angle = t * Math.PI * 0.48 + sceneIndex * 0.16;

    st.camera.position.x = Math.sin(angle) * 2.2;
    st.camera.position.y = 0.8 + Math.cos(t * Math.PI * 2) * 0.35;
    st.camera.position.z = 11.2 - sceneIndex * 0.25;
    st.camera.lookAt(0, -0.4, -6);

    st.points.rotation.y = t * 0.35;
    st.points.rotation.x = Math.sin(t * Math.PI) * 0.06;
    st.ring.rotation.y = -t * 0.24;
    st.grid.position.z = ((frame * 0.028) % 1.5) - 0.75;

    st.renderer.render(st.scene, st.camera);
  }, [frame, totalFrames, sceneIndex]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 pointer-events-none opacity-80"
      aria-hidden="true"
    />
  );
};
