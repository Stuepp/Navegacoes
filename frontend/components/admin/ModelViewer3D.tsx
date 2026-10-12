'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

interface ModelViewer3DProps {
  modelUrl?: string;
  className?: string;
}

export default function ModelViewer3D({ modelUrl, className = 'h-64' }: ModelViewer3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAutoRotate, setIsAutoRotate] = useState(false);
  const controlsRef = useRef<OrbitControls | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0f172a'); // slate-900

    const width = container.clientWidth || 300;
    const height = container.clientHeight || 250;

    // 2. Camera setup
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(4, 3, 5);

    // 3. Renderer setup
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    // 4. OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = isAutoRotate;
    controls.autoRotateSpeed = 2.0;
    controlsRef.current = controls;

    // 5. Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffecd2, 2.0); // Warm sun
    dirLight1.position.set(6, 10, 6);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x90caf9, 1.0); // Cool sky bounce
    dirLight2.position.set(-6, -4, -6);
    scene.add(dirLight2);

    // Grid Floor
    const gridHelper = new THREE.GridHelper(10, 20, 0xd97706, 0x334155);
    gridHelper.position.y = -0.5;
    scene.add(gridHelper);

    // Group to hold dynamic model
    const modelGroup = new THREE.Group();
    scene.add(modelGroup);

    // Helper: Create stylized fallback 3D Ship placeholder
    const createProceduralShip = () => {
      const shipGroup = new THREE.Group();

      // Hull
      const hullGeo = new THREE.BoxGeometry(3, 0.8, 1.2);
      const hullMat = new THREE.MeshStandardMaterial({
        color: 0x854d0e, // wood brown
        roughness: 0.6,
      });
      const hull = new THREE.Mesh(hullGeo, hullMat);
      hull.position.y = 0.2;
      shipGroup.add(hull);

      // Bow (Front cone)
      const bowGeo = new THREE.ConeGeometry(0.7, 1.2, 4);
      const bow = new THREE.Mesh(bowGeo, hullMat);
      bow.rotation.z = -Math.PI / 2;
      bow.position.set(1.8, 0.2, 0);
      shipGroup.add(bow);

      // Main Mast
      const mastGeo = new THREE.CylinderGeometry(0.06, 0.08, 2.8, 8);
      const mastMat = new THREE.MeshStandardMaterial({ color: 0x5a3410 });
      const mast = new THREE.Mesh(mastGeo, mastMat);
      mast.position.set(0.2, 1.6, 0);
      shipGroup.add(mast);

      // Sail
      const sailGeo = new THREE.PlaneGeometry(1.6, 1.4);
      const sailMat = new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        side: THREE.DoubleSide,
        roughness: 0.8,
      });
      const sail = new THREE.Mesh(sailGeo, sailMat);
      sail.position.set(0.2, 1.8, 0.1);
      sail.rotation.y = 0.1;
      shipGroup.add(sail);

      // Flag / Cross
      const flagGeo = new THREE.BoxGeometry(0.3, 0.15, 0.02);
      const flagMat = new THREE.MeshStandardMaterial({ color: 0xd97706 });
      const flag = new THREE.Mesh(flagGeo, flagMat);
      flag.position.set(0.35, 2.9, 0);
      shipGroup.add(flag);

      return shipGroup;
    };

    let isDisposed = false;

    // Load Model or Procedural Fallback
    if (modelUrl && (modelUrl.startsWith('blob:') || modelUrl.endsWith('.glb') || modelUrl.endsWith('.gltf'))) {
      setLoading(true);
      setError(null);
      const loader = new GLTFLoader();

      loader.load(
        modelUrl,
        (gltf) => {
          if (isDisposed) return;
          setLoading(false);

          // Center & scale model to fit
          const box = new THREE.Box3().setFromObject(gltf.scene);
          const center = new THREE.Vector3();
          const size = new THREE.Vector3();
          box.getCenter(center);
          box.getSize(size);

          gltf.scene.position.sub(center); // center model
          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          const scale = 2.5 / maxDim;
          gltf.scene.scale.setScalar(scale);

          modelGroup.add(gltf.scene);

          camera.position.set(3, 2, 4);
          controls.target.set(0, 0, 0);
          controls.update();
        },
        undefined,
        (err) => {
          if (isDisposed) return;
          setLoading(false);
          // If file not found or load fails, display procedural ship with notice
          setError('Could not load 3D file. Showing preview template.');
          modelGroup.add(createProceduralShip());
        }
      );
    } else {
      // Default historical ship mesh
      modelGroup.add(createProceduralShip());
    }

    // Animation loop
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // Resize handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      isDisposed = true;
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      controls.dispose();
      renderer.dispose();
      if (container && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [modelUrl]);

  // Update autoRotate when state changes
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = isAutoRotate;
    }
  }, [isAutoRotate]);

  const handleResetCamera = () => {
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
  };

  return (
    <div className={`relative w-full rounded-xl overflow-hidden border border-slate-700 bg-slate-950 flex flex-col ${className}`}>
      {/* 3D Canvas Mount */}
      <div ref={mountRef} className="w-full flex-1 min-h-[220px] cursor-grab active:cursor-grabbing" />

      {/* Floating Controls Overlay */}
      <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
        <button
          type="button"
          onClick={() => setIsAutoRotate(!isAutoRotate)}
          className={`px-2.5 py-1 text-xs rounded border transition ${
            isAutoRotate
              ? 'bg-amber-600 text-white border-amber-500'
              : 'bg-slate-800/80 hover:bg-slate-700 text-gray-300 border-slate-600'
          }`}
          title="Toggle Auto Rotation"
        >
          {isAutoRotate ? '⏸ Stop Spin' : '▶ Spin'}
        </button>
        <button
          type="button"
          onClick={handleResetCamera}
          className="px-2.5 py-1 text-xs rounded bg-slate-800/80 hover:bg-slate-700 text-gray-300 border border-slate-600 transition"
          title="Reset Camera View"
        >
          Reset View
        </button>
      </div>

      {/* Bottom Hint */}
      <div className="absolute bottom-2 left-3 text-[11px] text-gray-400 pointer-events-none bg-slate-900/80 px-2 py-0.5 rounded border border-slate-800 flex items-center gap-2">
        <span>🖱️ Drag to Rotate</span>
        <span>•</span>
        <span>Scroll to Zoom</span>
      </div>

      {/* Status Banners */}
      {loading && (
        <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center text-xs text-amber-400 font-semibold gap-2 z-20">
          <div className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          Loading 3D Model...
        </div>
      )}

      {error && (
        <div className="absolute top-3 left-3 bg-red-950/80 border border-red-700/80 text-red-300 text-[11px] px-2.5 py-1 rounded z-10">
          {error}
        </div>
      )}
    </div>
  );
}
