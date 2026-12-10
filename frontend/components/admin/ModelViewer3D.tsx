'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { resolveVesselModelUrl } from '@/lib/vesselModels';
import { getVesselHotspots, VesselHotspot } from '@/lib/vesselHotspots';
import { useLocale } from '@/hooks/useLocale';
import {
  createNauticalEnvironment,
  type NauticalEnvironmentHandle,
  type SkyTimeOfDay,
} from '@/lib/threeEnvironment';

interface ModelViewer3DProps {
  modelUrl?: string;
  className?: string;
  initialTimeOfDay?: SkyTimeOfDay;
  onExpand?: () => void;
}

function isWebGLSupported(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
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

function ModelViewerCanvas({
  modelUrl,
  className = 'h-64',
  initialTimeOfDay = 'day',
  onExpand,
}: ModelViewer3DProps) {
  const { locale } = useLocale();
  const lang = locale === 'pt-BR' ? 'pt' : 'en';
  const mountRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [isAutoRotate, setIsAutoRotate] = useState(false);
  const [isWavesEnabled, setIsWavesEnabled] = useState(true);
  const [timeOfDay, setTimeOfDay] = useState<SkyTimeOfDay>(initialTimeOfDay);
  const [showHotspots, setShowHotspots] = useState(true);
  const [showScaleInfo, setShowScaleInfo] = useState(false);
  const [selectedHotspot, setSelectedHotspot] = useState<VesselHotspot | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const envRef = useRef<NauticalEnvironmentHandle | null>(null);
  const timeOfDayRef = useRef<SkyTimeOfDay>(initialTimeOfDay);
  const wavesRef = useRef(true);
  const showHotspotsRef = useRef(true);
  const markerRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const resolvedUrl = modelUrl ? resolveVesselModelUrl(modelUrl) : undefined;
  const { hotspots, spec } = useMemo(() => getVesselHotspots(resolvedUrl), [resolvedUrl]);

  useEffect(() => {
    wavesRef.current = isWavesEnabled;
  }, [isWavesEnabled]);

  useEffect(() => {
    showHotspotsRef.current = showHotspots;
    if (!showHotspots) {
      setSelectedHotspot(null);
    }
  }, [showHotspots]);

  useEffect(() => {
    setSelectedHotspot(null);
  }, [resolvedUrl]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    if (!isWebGLSupported()) {
      setWebglUnavailable(true);
      return;
    }

    const scene = new THREE.Scene();

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 260;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 200);
    camera.position.set(3.4, 2.2, 4.1);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglUnavailable(true);
      return;
    }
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

    // Shared sky dome, sun/moon, stars, animated ocean, and day/night lighting
    const env = createNauticalEnvironment(scene, {
      radius: 42,
      initialMode: timeOfDayRef.current,
      showGrid: true,
      gridSize: 16,
    });
    envRef.current = env;

    const modelGroup = new THREE.Group();
    scene.add(modelGroup);
    const waveGroup = new THREE.Group();
    modelGroup.add(waveGroup);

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

          waveGroup.add(gltf.scene);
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
          waveGroup.add(fallback);
          activeShip = fallback;
        }
      );
    } else {
      const fallback = createProceduralFallback();
      waveGroup.add(fallback);
      activeShip = fallback;
    }

    const clock = new THREE.Clock();
    const projectedVec = new THREE.Vector3();
    let animationFrameId = 0;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (activeShip && wavesRef.current) {
        waveGroup.rotation.z = Math.sin(t * 1.1) * 0.025;
        waveGroup.rotation.x = Math.cos(t * 0.85) * 0.032;
        waveGroup.position.y = Math.sin(t * 1.45) * 0.025;
        if (activeSails) {
          activeSails.scale.set(1 + Math.sin(t * 2.1) * 0.025, 1, 1);
        }
      } else if (activeShip) {
        waveGroup.rotation.set(0, 0, 0);
        waveGroup.position.y = 0;
        if (activeSails) activeSails.scale.set(1, 1, 1);
      }

      env.update(t, wavesRef.current);
      controls.update();
      renderer.render(scene, camera);

      if (showHotspotsRef.current && container) {
        waveGroup.updateMatrixWorld();
        const cw = container.clientWidth || 320;
        const ch = container.clientHeight || 260;
        for (const h of hotspots) {
          const el = markerRefs.current[h.id];
          if (!el) continue;
          projectedVec.set(h.position[0], h.position[1], h.position[2]);
          projectedVec.applyMatrix4(waveGroup.matrixWorld);
          projectedVec.project(camera);
          if (projectedVec.z >= 1 || projectedVec.z <= -1) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
          } else {
            const x = (projectedVec.x * 0.5 + 0.5) * cw;
            const y = (-projectedVec.y * 0.5 + 0.5) * ch;
            el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
            el.style.opacity = '1';
            el.style.pointerEvents = 'auto';
          }
        }
      }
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
      env.dispose();
      envRef.current = null;
      disposeObject3D(modelGroup);
      renderer.dispose();
      if (container && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [resolvedUrl, hotspots]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = isAutoRotate;
    }
  }, [isAutoRotate]);

  useEffect(() => {
    timeOfDayRef.current = timeOfDay;
    envRef.current?.setTimeOfDay(timeOfDay);
  }, [timeOfDay]);

  const handleResetCamera = () => {
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
  };

  if (webglUnavailable) {
    return (
      <div className={`relative w-full rounded-xl overflow-hidden border border-slate-700 bg-slate-950 p-4 flex flex-col justify-between gap-3 ${className}`}>
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
              {spec.typeLabel[lang]}
            </span>
            <span className="text-[11px] text-slate-400">
              {lang === 'pt' ? 'Modo sem WebGL' : 'WebGL Fallback'}
            </span>
          </div>
          <p className="text-xs text-slate-300">
            {spec.lengthMeters} m × {spec.beamMeters} m • {lang === 'pt' ? 'Tripulação' : 'Crew'}: {spec.crewCapacity}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">{spec.comparisonNote[lang]}</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 overflow-y-auto">
          {hotspots.map((h) => (
            <div key={h.id} className="rounded-lg bg-slate-900/80 border border-slate-800 p-2">
              <p className="text-xs font-semibold text-amber-300">{h.title[lang]}</p>
              <p className="text-[11px] text-slate-400 leading-snug mt-0.5">{h.description[lang]}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-full rounded-xl overflow-hidden border border-slate-700 bg-slate-950 flex flex-col ${className}`}>
      <div ref={mountRef} className="w-full flex-1 min-h-[220px] cursor-grab active:cursor-grabbing" />

      {showHotspots && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
          {hotspots.map((h, idx) => {
            const isSelected = selectedHotspot?.id === h.id;
            return (
              <button
                key={h.id}
                ref={(el) => {
                  markerRefs.current[h.id] = el;
                }}
                type="button"
                onClick={() => setSelectedHotspot((prev) => (prev?.id === h.id ? null : h))}
                style={{ opacity: 0 }}
                className={`absolute top-0 left-0 w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center border shadow-lg transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-amber-400 text-slate-950 border-white ring-2 ring-amber-300/60'
                    : 'bg-slate-900/85 text-amber-300 border-amber-400/80 hover:bg-amber-500 hover:text-slate-950'
                }`}
                title={h.title[lang]}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      )}

      {selectedHotspot && (
        <div className="absolute bottom-9 left-3 right-3 sm:right-auto sm:max-w-xs bg-slate-900/95 backdrop-blur-md border border-amber-500/40 rounded-lg p-2.5 shadow-xl z-20">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-bold text-amber-300">{selectedHotspot.title[lang]}</p>
            <button
              type="button"
              onClick={() => setSelectedHotspot(null)}
              className="text-slate-400 hover:text-white text-xs leading-none cursor-pointer"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
          <p className="text-[11px] text-slate-200 mt-1 leading-relaxed">
            {selectedHotspot.description[lang]}
          </p>
        </div>
      )}

      <div className="absolute top-3 right-3 flex flex-wrap items-center justify-end gap-1.5 z-10">
        <button
          type="button"
          onClick={() => setShowHotspots((prev) => !prev)}
          className={`px-2 py-1 text-xs rounded border transition cursor-pointer ${
            showHotspots
              ? 'bg-amber-500/90 text-slate-950 font-semibold border-amber-300'
              : 'bg-slate-800/80 hover:bg-slate-700 text-gray-300 border-slate-600'
          }`}
          title={lang === 'pt' ? 'Mostrar/ocultar pontos de interesse' : 'Toggle 3D Hotspots'}
        >
          📍 {lang === 'pt' ? 'Pontos' : 'Hotspots'}
        </button>
        <button
          type="button"
          onClick={() => setShowScaleInfo((prev) => !prev)}
          className={`px-2 py-1 text-xs rounded border transition cursor-pointer ${
            showScaleInfo
              ? 'bg-emerald-600/85 text-white border-emerald-400'
              : 'bg-slate-800/80 hover:bg-slate-700 text-gray-300 border-slate-600'
          }`}
          title={lang === 'pt' ? 'Comparação de escala real' : 'Real-world scale comparison'}
        >
          📏 {spec.lengthMeters}m
        </button>
        <button
          type="button"
          onClick={() => setIsWavesEnabled((prev) => !prev)}
          className={`px-2 py-1 text-xs rounded border transition cursor-pointer ${
            isWavesEnabled
              ? 'bg-sky-600/80 text-white border-sky-500'
              : 'bg-slate-800/80 hover:bg-slate-700 text-gray-300 border-slate-600'
          }`}
          title="Toggle Sea Motion"
        >
          🌊
        </button>
        <button
          type="button"
          onClick={() => setIsAutoRotate((prev) => !prev)}
          className={`px-2 py-1 text-xs rounded border transition cursor-pointer ${
            isAutoRotate
              ? 'bg-amber-600 text-white border-amber-500'
              : 'bg-slate-800/80 hover:bg-slate-700 text-gray-300 border-slate-600'
          }`}
          title="Toggle Auto Rotation"
        >
          {isAutoRotate ? '⏸' : '▶'}
        </button>
        <button
          type="button"
          onClick={() => setTimeOfDay((prev) => (prev === 'day' ? 'night' : 'day'))}
          className={`px-2 py-1 text-xs rounded border transition cursor-pointer ${
            timeOfDay === 'night'
              ? 'bg-indigo-900/90 text-amber-200 border-indigo-500/70'
              : 'bg-amber-400/90 text-slate-950 font-semibold border-amber-300'
          }`}
          title={
            lang === 'pt'
              ? timeOfDay === 'day'
                ? 'Alternar para céu noturno'
                : 'Alternar para céu diurno'
              : timeOfDay === 'day'
                ? 'Switch to Night Sky'
                : 'Switch to Day Sky'
          }
          aria-label={timeOfDay === 'day' ? 'Switch to Night Sky' : 'Switch to Day Sky'}
        >
          {timeOfDay === 'day' ? '☀️' : '🌙'}
        </button>
        <button
          type="button"
          onClick={handleResetCamera}
          className="px-2 py-1 text-xs rounded bg-slate-800/80 hover:bg-slate-700 text-gray-300 border border-slate-600 transition cursor-pointer"
          title="Reset Camera View"
        >
          ↺
        </button>
        {onExpand && (
          <button
            type="button"
            onClick={onExpand}
            className="px-2 py-1 text-xs rounded bg-slate-800/85 hover:bg-amber-600 text-amber-300 hover:text-white border border-amber-500/50 transition cursor-pointer"
            title={lang === 'pt' ? 'Ampliar visualização 3D' : 'Expand 3D View'}
            aria-label={lang === 'pt' ? 'Ampliar visualização 3D' : 'Expand 3D View'}
          >
            ⤢
          </button>
        )}
      </div>

      {showScaleInfo && (
        <div className="absolute top-12 right-3 max-w-[230px] bg-slate-900/95 backdrop-blur-md border border-emerald-500/40 rounded-lg p-2.5 shadow-xl z-20 text-[11px] text-slate-200">
          <p className="font-bold text-emerald-300 mb-1">{spec.typeLabel[lang]}</p>
          <p>{lang === 'pt' ? 'Comprimento' : 'Length'}: ~{spec.lengthMeters} m</p>
          <p>{lang === 'pt' ? 'Boca (largura)' : 'Beam'}: ~{spec.beamMeters} m</p>
          <p>{lang === 'pt' ? 'Tripulação' : 'Crew'}: {spec.crewCapacity}</p>
          <p className="text-slate-400 mt-1 border-t border-slate-800 pt-1">{spec.comparisonNote[lang]}</p>
        </div>
      )}

      <div className="absolute bottom-2 left-3 text-[11px] text-gray-400 pointer-events-none bg-slate-900/80 px-2 py-0.5 rounded border border-slate-800 flex items-center gap-2">
        <span>🖱️ {lang === 'pt' ? 'Arraste para girar' : 'Drag to Rotate'}</span>
        <span>•</span>
        <span>{lang === 'pt' ? 'Scroll para zoom' : 'Scroll to Zoom'}</span>
      </div>

      {loading && (
        <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center text-xs text-amber-400 font-semibold gap-2 z-20">
          <div className="w-5 h-5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          <span>{lang === 'pt' ? 'Carregando modelo 3D...' : 'Loading 3D Model...'}</span>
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

export default function ModelViewer3D(props: ModelViewer3DProps) {
  return (
    <Suspense
      fallback={
        <div className={`w-full rounded-xl border border-slate-700 bg-slate-950 animate-pulse flex items-center justify-center text-xs text-slate-400 ${props.className ?? 'h-64'}`}>
          Loading 3D Viewer...
        </div>
      }
    >
      <ModelViewerCanvas {...props} />
    </Suspense>
  );
}
