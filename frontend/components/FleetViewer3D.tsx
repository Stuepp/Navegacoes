'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Vessel } from '@/types/api';
import { resolveVesselModelUrl } from '@/lib/vesselModels';
import {
  createNauticalEnvironment,
  type NauticalEnvironmentHandle,
  type SkyTimeOfDay,
} from '@/lib/threeEnvironment';

interface FleetViewer3DProps {
  vessels: Vessel[];
  expeditionName?: string;
  className?: string;
  initialTimeOfDay?: SkyTimeOfDay;
}

type FormationMode = 'armada' | 'lineup';
type CameraPreset = 'iso' | 'broadside' | 'bow' | 'top';

interface ShipEntry {
  vessel: Vessel;
  modelUrl: string;
  group: THREE.Group;
  sails: THREE.Object3D | null;
  topY: number;
  phase: number;
  armadaPos: THREE.Vector3;
  lineupPos: THREE.Vector3;
}

function disposeSceneResources(root: THREE.Object3D) {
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

function getFormationPosition(index: number, total: number, mode: FormationMode): THREE.Vector3 {
  if (mode === 'lineup') {
    const spacing = 4.6;
    const z = (index - (total - 1) / 2) * spacing;
    return new THREE.Vector3(0, 0, z);
  }

  // Armada V-formation: Flagship (index 0) leads ahead; escort ships fan out astern
  if (index === 0) return new THREE.Vector3(4.2, 0, 0);
  const rank = Math.ceil(index / 2);
  const side = index % 2 === 1 ? -1 : 1;
  const x = 4.2 - rank * 6.4;
  const z = side * rank * 5.4;
  return new THREE.Vector3(x, 0, z);
}

export default function FleetViewer3D({
  vessels,
  expeditionName,
  className = 'h-[500px]',
  initialTimeOfDay = 'day',
}: FleetViewer3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formation, setFormation] = useState<FormationMode>('armada');
  const [focusedVesselId, setFocusedVesselId] = useState<number | null>(null);
  const [isWavesEnabled, setIsWavesEnabled] = useState(true);
  const [isAutoRotate, setIsAutoRotate] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [timeOfDay, setTimeOfDay] = useState<SkyTimeOfDay>(initialTimeOfDay);

  const formationRef = useRef<FormationMode>('armada');
  const focusedIdRef = useRef<number | null>(null);
  const wavesRef = useRef(true);
  const showLabelsRef = useRef(true);
  const envRef = useRef<NauticalEnvironmentHandle | null>(null);
  const timeOfDayRef = useRef<SkyTimeOfDay>(initialTimeOfDay);

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const shipsRef = useRef<ShipEntry[]>([]);
  const desiredCamPosRef = useRef<THREE.Vector3 | null>(null);
  const desiredTargetRef = useRef<THREE.Vector3 | null>(null);

  const normalizedVessels = useMemo(() => {
    return vessels.map((v) => ({
      vessel: v,
      modelUrl: resolveVesselModelUrl(v),
    }));
  }, [vessels]);

  useEffect(() => {
    formationRef.current = formation;
  }, [formation]);

  useEffect(() => {
    focusedIdRef.current = focusedVesselId;
  }, [focusedVesselId]);

  useEffect(() => {
    wavesRef.current = isWavesEnabled;
  }, [isWavesEnabled]);

  useEffect(() => {
    showLabelsRef.current = showLabels;
  }, [showLabels]);

  const applyCameraPreset = (preset: CameraPreset, targetVesselId: number | null = focusedIdRef.current) => {
    const ships = shipsRef.current;
    const focused = targetVesselId !== null ? ships.find((s) => s.vessel.id === targetVesselId) : null;

    if (focused) {
      const anchor = formationRef.current === 'armada' ? focused.armadaPos : focused.lineupPos;
      const target = new THREE.Vector3(anchor.x, 2.2, anchor.z);
      let offset: THREE.Vector3;
      if (preset === 'broadside') offset = new THREE.Vector3(0.4, 2.8, 12.5);
      else if (preset === 'bow') offset = new THREE.Vector3(12.5, 3.2, 1.5);
      else if (preset === 'top') offset = new THREE.Vector3(0.1, 15.5, 0.1);
      else offset = new THREE.Vector3(8.5, 4.8, 9.5);

      desiredTargetRef.current = target;
      desiredCamPosRef.current = anchor.clone().add(offset);
      return;
    }

    const total = ships.length || 1;
    const spread = Math.max(1, total * 0.42);
    const center = new THREE.Vector3(0, 2.3, 0);

    if (preset === 'broadside') {
      desiredTargetRef.current = center;
      desiredCamPosRef.current = new THREE.Vector3(0.4, 3.8, 14.5 * spread);
    } else if (preset === 'bow') {
      desiredTargetRef.current = center;
      desiredCamPosRef.current = new THREE.Vector3(15.5 * spread, 4.4, 0.2);
    } else if (preset === 'top') {
      desiredTargetRef.current = new THREE.Vector3(0, 0, 0);
      desiredCamPosRef.current = new THREE.Vector3(0.1, 19.5 * spread, 0.1);
    } else {
      desiredTargetRef.current = center;
      desiredCamPosRef.current = new THREE.Vector3(9.2 * spread, 8.8, 16.5 * spread);
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 480;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 200);
    camera.position.set(11.6, 8.8, 20.8);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 2.2, 0);
    controls.minDistance = 4;
    controls.maxDistance = 42;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.autoRotate = isAutoRotate;
    controls.autoRotateSpeed = 0.9;
    controlsRef.current = controls;

    // Cancel camera tween if user drags manually
    const onControlStart = () => {
      desiredCamPosRef.current = null;
      desiredTargetRef.current = null;
    };
    controls.addEventListener('start', onControlStart);

    // Shared sky dome, sun/moon, stars, animated ocean, and day/night lighting
    const env = createNauticalEnvironment(scene, {
      radius: 75,
      initialMode: timeOfDayRef.current,
      showGrid: true,
      gridSize: 44,
    });
    envRef.current = env;

    const fleetRoot = new THREE.Group();
    scene.add(fleetRoot);

    let isDisposed = false;
    const loader = new GLTFLoader();
    const templateCache = new Map<string, THREE.Group>();

    async function loadFleet() {
      setLoading(true);
      setError(null);
      shipsRef.current = [];

      try {
        const uniqueUrls = Array.from(new Set(normalizedVessels.map((v) => v.modelUrl)));
        await Promise.all(
          uniqueUrls.map(
            (url) =>
              new Promise<void>((resolve, reject) => {
                loader.load(
                  url,
                  (gltf) => {
                    if (isDisposed) {
                      disposeSceneResources(gltf.scene);
                      resolve();
                      return;
                    }
                    templateCache.set(url, gltf.scene);
                    resolve();
                  },
                  undefined,
                  (err) => reject(err)
                );
              })
          )
        );

        if (isDisposed) return;

        const entries: ShipEntry[] = normalizedVessels.map((item, idx) => {
          const template = templateCache.get(item.modelUrl);
          const shipGroup = template ? template.clone(true) : new THREE.Group();
          const armadaPos = getFormationPosition(idx, normalizedVessels.length, 'armada');
          const lineupPos = getFormationPosition(idx, normalizedVessels.length, 'lineup');

          const startPos = formationRef.current === 'armada' ? armadaPos : lineupPos;
          shipGroup.position.copy(startPos);
          fleetRoot.add(shipGroup);

          const box = new THREE.Box3().setFromObject(shipGroup);
          const topY = Number.isFinite(box.max.y) ? box.max.y : 6.0;

          return {
            vessel: item.vessel,
            modelUrl: item.modelUrl,
            group: shipGroup,
            sails: shipGroup.getObjectByName('Sails') ?? null,
            topY,
            phase: idx * 1.45,
            armadaPos,
            lineupPos,
          };
        });

        shipsRef.current = entries;
        setLoading(false);
        applyCameraPreset('iso', null);
      } catch {
        if (isDisposed) return;
        setLoading(false);
        setError('Could not load one or more 3D vessel models.');
      }
    }

    loadFleet();

    const clock = new THREE.Clock();
    const projVec = new THREE.Vector3();
    let animationFrameId = 0;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const curW = container.clientWidth || 720;
      const curH = container.clientHeight || 480;

      // Smoothly transition camera if preset or vessel focus was triggered
      if (desiredCamPosRef.current && desiredTargetRef.current) {
        camera.position.lerp(desiredCamPosRef.current, 0.08);
        controls.target.lerp(desiredTargetRef.current, 0.08);
        if (
          camera.position.distanceTo(desiredCamPosRef.current) < 0.05 &&
          controls.target.distanceTo(desiredTargetRef.current) < 0.05
        ) {
          desiredCamPosRef.current = null;
          desiredTargetRef.current = null;
        }
      }

      // Smoothly interpolate formation positions, wave motion, and projected 2D labels
      for (const entry of shipsRef.current) {
        const targetPos = formationRef.current === 'armada' ? entry.armadaPos : entry.lineupPos;
        entry.group.position.x = THREE.MathUtils.lerp(entry.group.position.x, targetPos.x, 0.08);
        entry.group.position.z = THREE.MathUtils.lerp(entry.group.position.z, targetPos.z, 0.08);

        if (wavesRef.current) {
          entry.group.rotation.z = Math.sin(t * 1.05 + entry.phase) * 0.024;
          entry.group.rotation.x = Math.cos(t * 0.85 + entry.phase) * 0.032;
          entry.group.position.y = Math.sin(t * 1.35 + entry.phase) * 0.04;
          if (entry.sails) {
            entry.sails.scale.set(1 + Math.sin(t * 2.0 + entry.phase) * 0.025, 1, 1);
          }
        } else {
          entry.group.rotation.set(0, 0, 0);
          entry.group.position.y = 0;
          if (entry.sails) entry.sails.scale.set(1, 1, 1);
        }

        const labelEl = labelRefs.current[entry.vessel.id];
        if (labelEl) {
          if (!showLabelsRef.current) {
            labelEl.style.opacity = '0';
          } else {
            projVec.set(
              entry.group.position.x,
              entry.topY + 0.55 + entry.group.position.y,
              entry.group.position.z
            );
            projVec.project(camera);
            if (projVec.z > 1) {
              labelEl.style.opacity = '0';
            } else {
              const screenX = (projVec.x * 0.5 + 0.5) * curW;
              const screenY = (-projVec.y * 0.5 + 0.5) * curH;
              labelEl.style.opacity = '1';
              labelEl.style.transform = `translate(${screenX}px, ${screenY}px) translate(-50%, -100%)`;
            }
          }
        }
      }

      env.update(t, wavesRef.current);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      isDisposed = true;
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      cancelAnimationFrame(animationFrameId);
      controls.dispose();
      env.dispose();
      envRef.current = null;
      disposeSceneResources(fleetRoot);
      templateCache.forEach((tmpl) => disposeSceneResources(tmpl));
      templateCache.clear();
      renderer.dispose();
      if (container && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [normalizedVessels]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = isAutoRotate;
    }
  }, [isAutoRotate]);

  useEffect(() => {
    timeOfDayRef.current = timeOfDay;
    envRef.current?.setTimeOfDay(timeOfDay);
  }, [timeOfDay]);

  const handleSelectVessel = (vesselId: number | null) => {
    setFocusedVesselId(vesselId);
    applyCameraPreset('iso', vesselId);
  };

  const handleToggleFormation = (next: FormationMode) => {
    setFormation(next);
    formationRef.current = next;
    applyCameraPreset(next === 'lineup' ? 'broadside' : 'iso', focusedIdRef.current);
  };

  return (
    <div className={`relative w-full rounded-xl overflow-hidden border border-slate-700 bg-slate-950 flex flex-col ${className}`}>
      <div ref={mountRef} className="w-full flex-1 min-h-[340px] cursor-grab active:cursor-grabbing" />

      {/* Projected 2D Floating Ship Nameplates */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {normalizedVessels.map(({ vessel }) => {
          const isFocused = focusedVesselId === vessel.id;
          return (
            <div
              key={vessel.id}
              ref={(el) => {
                labelRefs.current[vessel.id] = el;
              }}
              style={{ opacity: 0, left: 0, top: 0 }}
              className={`absolute transition-opacity duration-150 px-2.5 py-1 rounded-lg border text-center shadow-lg backdrop-blur-xs whitespace-nowrap ${
                isFocused
                  ? 'bg-amber-950/90 border-amber-400 text-amber-200'
                  : 'bg-slate-900/85 border-slate-600/80 text-white'
              }`}
            >
              <div className="text-[11px] font-bold leading-tight">{vessel.name}</div>
              {vessel.vessel_class?.name && (
                <div className="text-[9px] text-sky-300 leading-tight">{vessel.vessel_class.name}</div>
              )}
            </div>
          );
        })}
      </div>

      {/* Top-Left Title & Scale Badge */}
      <div className="absolute top-3 left-3 z-20 bg-slate-900/85 backdrop-blur-xs border border-slate-700/80 rounded-lg px-3 py-1.5 pointer-events-none">
        <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
          <span>⚓</span>
          <span>{expeditionName ? `${expeditionName} — Armada` : 'Fleet 3D Formation'}</span>
        </div>
        <div className="text-[10px] text-gray-400">
          {normalizedVessels.length} vessels • True relative scale (Nau 10u vs. Caravela 7.8u)
        </div>
      </div>

      {/* Top-Right Formation & Camera Controls */}
      <div className="absolute top-3 right-3 z-20 flex flex-wrap justify-end items-center gap-1.5 max-w-[65%]">
        <div className="bg-slate-900/85 border border-slate-700 rounded-lg p-0.5 flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => handleToggleFormation('armada')}
            className={`px-2 py-1 text-[11px] font-semibold rounded transition cursor-pointer ${
              formation === 'armada'
                ? 'bg-amber-600 text-white'
                : 'text-gray-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            Armada V
          </button>
          <button
            type="button"
            onClick={() => handleToggleFormation('lineup')}
            className={`px-2 py-1 text-[11px] font-semibold rounded transition cursor-pointer ${
              formation === 'lineup'
                ? 'bg-amber-600 text-white'
                : 'text-gray-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            Side-by-Side
          </button>
        </div>

        <div className="bg-slate-900/85 border border-slate-700 rounded-lg p-0.5 flex items-center gap-0.5">
          {([
            ['iso', '3/4'],
            ['broadside', 'Side'],
            ['bow', 'Bow'],
            ['top', 'Top'],
          ] as [CameraPreset, string][]).map(([preset, label]) => (
            <button
              key={preset}
              type="button"
              onClick={() => applyCameraPreset(preset)}
              className="px-2 py-1 text-[11px] text-gray-300 hover:text-white hover:bg-slate-800 rounded transition cursor-pointer"
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowLabels((p) => !p)}
          className={`px-2 py-1 text-[11px] rounded border transition cursor-pointer ${
            showLabels
              ? 'bg-slate-800 text-sky-300 border-sky-500/50'
              : 'bg-slate-900/80 text-gray-400 border-slate-700'
          }`}
        >
          🏷 Labels
        </button>

        <button
          type="button"
          onClick={() => setIsWavesEnabled((p) => !p)}
          className={`px-2 py-1 text-[11px] rounded border transition cursor-pointer ${
            isWavesEnabled
              ? 'bg-sky-600/80 text-white border-sky-500'
              : 'bg-slate-900/80 text-gray-300 border-slate-700'
          }`}
        >
          🌊 Waves
        </button>

        <button
          type="button"
          onClick={() => setTimeOfDay((p) => (p === 'day' ? 'night' : 'day'))}
          className={`px-2 py-1 text-[11px] rounded border transition cursor-pointer ${
            timeOfDay === 'night'
              ? 'bg-indigo-900/90 text-amber-200 border-indigo-500/70'
              : 'bg-amber-400/90 text-slate-950 font-semibold border-amber-300'
          }`}
          title={timeOfDay === 'day' ? 'Switch to Night Sky' : 'Switch to Day Sky'}
          aria-label={timeOfDay === 'day' ? 'Switch to Night Sky' : 'Switch to Day Sky'}
        >
          {timeOfDay === 'day' ? '☀️ Day' : '🌙 Night'}
        </button>

        <button
          type="button"
          onClick={() => setIsAutoRotate((p) => !p)}
          className={`px-2 py-1 text-[11px] rounded border transition cursor-pointer ${
            isAutoRotate
              ? 'bg-amber-600 text-white border-amber-500'
              : 'bg-slate-900/80 text-gray-300 border-slate-700'
          }`}
        >
          {isAutoRotate ? '⏸ Spin' : '▶ Spin'}
        </button>
      </div>

      {/* Bottom Interactive Vessel Focus Bar */}
      <div className="absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto bg-slate-900/85 backdrop-blur-xs px-2 py-1.5 rounded-lg border border-slate-700/80">
          <button
            type="button"
            onClick={() => handleSelectVessel(null)}
            className={`px-2.5 py-1 rounded text-[11px] font-semibold transition cursor-pointer ${
              focusedVesselId === null
                ? 'bg-amber-600 text-white shadow'
                : 'bg-slate-800 hover:bg-slate-700 text-gray-300'
            }`}
          >
            All Fleet ({normalizedVessels.length})
          </button>
          {normalizedVessels.map(({ vessel }) => (
            <button
              key={vessel.id}
              type="button"
              onClick={() => handleSelectVessel(vessel.id)}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition cursor-pointer flex items-center gap-1 ${
                focusedVesselId === vessel.id
                  ? 'bg-sky-600 text-white shadow'
                  : 'bg-slate-800 hover:bg-slate-700 text-gray-300'
              }`}
            >
              <span>⛵</span>
              <span>{vessel.name}</span>
            </button>
          ))}
        </div>

        <div className="hidden sm:flex items-center gap-2 text-[11px] text-gray-400 bg-slate-900/80 px-2.5 py-1 rounded border border-slate-800">
          <span>🖱️ Drag to Orbit</span>
          <span>•</span>
          <span>Scroll to Zoom</span>
        </div>
      </div>

      {loading && (
        <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center text-xs text-amber-400 font-semibold gap-2 z-30">
          <div className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          Loading 3D Armada Fleet...
        </div>
      )}

      {error && (
        <div className="absolute top-14 left-3 bg-red-950/85 border border-red-700/80 text-red-300 text-xs px-3 py-1.5 rounded z-30">
          {error}
        </div>
      )}
    </div>
  );
}
