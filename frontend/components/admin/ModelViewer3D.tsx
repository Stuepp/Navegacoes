'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { resolveVesselModelUrl } from '@/lib/vesselModels';

interface ModelViewer3DProps {
  modelUrl?: string;
  className?: string;
}

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => m?.dispose());
    } else if (mat) {
      mat.dispose();
    }
  });
}

export default function ModelViewer3D({ modelUrl, className = 'h-64' }: ModelViewer3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAutoRotate, setIsAutoRotate] = useState(false);
  const [isWavesEnabled, setIsWavesEnabled] = useState(true);
  const controlsRef = useRef<OrbitControls | null>(null);
  const wavesRef = useRef(true);

  const resolvedUrl = modelUrl ? resolveVesselModelUrl(modelUrl) : undefined;

  useEffect(() => {
    wavesRef.current = isWavesEnabled;
  }, [isWavesEnabled]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1628');

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 260;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 200);
    camera.position.set(3.4, 2.2, 4.1);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 0.85, 0);
    controls.minDistance = 1.5;
    controls.maxDistance = 16;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.autoRotate = isAutoRotate;
    controls.autoRotateSpeed = 1.6;
    controls.saveState();
    controlsRef.current = controls;

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.35);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    sunLight.position.set(6, 10, 6);
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.9);
    fillLight.position.set(-6, 4, -6);
    scene.add(fillLight);

    // Translucent ocean plane + reference grid at waterline (y = 0)
    const waterGeo = new THREE.PlaneGeometry(24, 24);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0f3b5c,
      transparent: true,
      opacity: 0.45,
      roughness: 0.35,
      metalness: 0.1,
    });
    const waterPlane = new THREE.Mesh(waterGeo, waterMat);
    waterPlane.rotation.x = -Math.PI / 2;
    waterPlane.position.y = 0;
    scene.add(waterPlane);

    const gridHelper = new THREE.GridHelper(12, 24, 0xd97706, 0x334155);
    gridHelper.position.y = 0.004;
    scene.add(gridHelper);

    const modelGroup = new THREE.Group();
    scene.add(modelGroup);

    let activeShip: THREE.Object3D | null = null;
    let activeSails: THREE.Object3D | null = null;

    const createProceduralFallback = () => {
      const shipGroup = new THREE.Group();
      const hullGeo = new THREE.BoxGeometry(2.6, 0.65, 1.0);
      const hullMat = new THREE.MeshStandardMaterial({ color: 0x6b3e1b, roughness: 0.75 });
      const hull = new THREE.Mesh(hullGeo, hullMat);
      hull.position.y = 0.22;
      shipGroup.add(hull);

      const mastGeo = new THREE.CylinderGeometry(0.05, 0.07, 2.4, 8);
      const mastMat = new THREE.MeshStandardMaterial({ color: 0x7c502b });
      const mast = new THREE.Mesh(mastGeo, mastMat);
      mast.position.set(0.1, 1.4, 0);
      shipGroup.add(mast);

      const sailGeo = new THREE.PlaneGeometry(1.4, 1.2);
      const sailMat = new THREE.MeshStandardMaterial({ color: 0xf4ead5, side: THREE.DoubleSide });
      const sail = new THREE.Mesh(sailGeo, sailMat);
      sail.position.set(0.2, 1.5, 0);
      sail.rotation.y = Math.PI / 2;
      shipGroup.add(sail);
      return shipGroup;
    };

    let isDisposed = false;

    if (
      resolvedUrl &&
      (resolvedUrl.startsWith('blob:') ||
        resolvedUrl.endsWith('.glb') ||
        resolvedUrl.endsWith('.gltf'))
    ) {
      setLoading(true);
      setError(null);
      const loader = new GLTFLoader();

      loader.load(
        resolvedUrl,
        (gltf) => {
          if (isDisposed) {
            disposeObject3D(gltf.scene);
            return;
          }
          setLoading(false);

          const box = new THREE.Box3().setFromObject(gltf.scene);
          const center = new THREE.Vector3();
          const size = new THREE.Vector3();
          box.getCenter(center);
          box.getSize(size);

          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          const scale = 3.2 / maxDim;

          // Scale first, then center horizontally while keeping waterline (y = 0) on the ocean plane
          gltf.scene.scale.setScalar(scale);
          gltf.scene.position.set(-center.x * scale, 0, -center.z * scale);

          modelGroup.add(gltf.scene);
          activeShip = gltf.scene;
          activeSails = gltf.scene.getObjectByName('Sails') ?? null;

          const scaledHeight = size.y * scale;
          camera.position.set(3.4, Math.max(1.8, scaledHeight * 0.95), 4.1);
          controls.target.set(0, Math.max(0.55, scaledHeight * 0.34), 0);
          controls.update();
          controls.saveState();
        },
        undefined,
        () => {
          if (isDisposed) return;
          setLoading(false);
          setError('Could not load 3D file. Showing preview template.');
          const fallback = createProceduralFallback();
          modelGroup.add(fallback);
          activeShip = fallback;
        }
      );
    } else {
      const fallback = createProceduralFallback();
      modelGroup.add(fallback);
      activeShip = fallback;
    }

    const clock = new THREE.Clock();
    let animationFrameId = 0;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (activeShip && wavesRef.current) {
        activeShip.rotation.z = Math.sin(t * 1.1) * 0.025;
        activeShip.rotation.x = Math.cos(t * 0.85) * 0.032;
        activeShip.position.y = Math.sin(t * 1.45) * 0.025;
        if (activeSails) {
          activeSails.scale.set(1 + Math.sin(t * 2.1) * 0.025, 1, 1);
        }
      } else if (activeShip) {
        activeShip.rotation.set(0, 0, 0);
        activeShip.position.y = 0;
        if (activeSails) activeSails.scale.set(1, 1, 1);
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 260;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      isDisposed = true;
      resizeObserver.disconnect();
      cancelAnimationFrame(animationFrameId);
      controls.dispose();
      waterGeo.dispose();
      waterMat.dispose();
      disposeObject3D(modelGroup);
      renderer.dispose();
      if (container && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [resolvedUrl]);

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
      <div ref={mountRef} className="w-full flex-1 min-h-[220px] cursor-grab active:cursor-grabbing" />

      <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
        <button
          type="button"
          onClick={() => setIsWavesEnabled((prev) => !prev)}
          className={`px-2.5 py-1 text-xs rounded border transition cursor-pointer ${
            isWavesEnabled
              ? 'bg-sky-600/80 text-white border-sky-500'
              : 'bg-slate-800/80 hover:bg-slate-700 text-gray-300 border-slate-600'
          }`}
          title="Toggle Sea Motion"
        >
          🌊 Waves
        </button>
        <button
          type="button"
          onClick={() => setIsAutoRotate((prev) => !prev)}
          className={`px-2.5 py-1 text-xs rounded border transition cursor-pointer ${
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
          className="px-2.5 py-1 text-xs rounded bg-slate-800/80 hover:bg-slate-700 text-gray-300 border border-slate-600 transition cursor-pointer"
          title="Reset Camera View"
        >
          Reset View
        </button>
      </div>

      <div className="absolute bottom-2 left-3 text-[11px] text-gray-400 pointer-events-none bg-slate-900/80 px-2 py-0.5 rounded border border-slate-800 flex items-center gap-2">
        <span>🖱️ Drag to Rotate</span>
        <span>•</span>
        <span>Scroll to Zoom</span>
      </div>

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
