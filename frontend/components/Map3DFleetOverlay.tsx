'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { MapRef } from 'react-map-gl/maplibre';
import type { Vessel } from '@/types/api';
import { resolveVesselModelUrl } from '@/lib/vesselModels';

interface Map3DFleetOverlayProps {
  mapRef: React.RefObject<MapRef | null>;
  coord: [number, number];
  bearingDeg: number;
  vessels?: Vessel[];
  onWebGLFallback?: (failed: boolean) => void;
}

interface OverlayShip {
  group: THREE.Group;
  phase: number;
}

function disposeObjectResources(root: THREE.Object3D) {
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

function getCompactFormationOffset(index: number): THREE.Vector3 {
  if (index === 0) return new THREE.Vector3(0.85, 0, 0);
  if (index === 1) return new THREE.Vector3(-1.05, 0, -1.15);
  if (index === 2) return new THREE.Vector3(-1.05, 0, 1.15);
  return new THREE.Vector3(-2.55, 0, 0);
}

export default function Map3DFleetOverlay({
  mapRef,
  coord,
  bearingDeg,
  vessels = [],
  onWebGLFallback,
}: Map3DFleetOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const coordRef = useRef<[number, number]>(coord);
  const bearingRef = useRef<number>(bearingDeg);
  const fallbackRef = useRef(onWebGLFallback);

  useEffect(() => {
    coordRef.current = coord;
  }, [coord]);

  useEffect(() => {
    bearingRef.current = bearingDeg;
  }, [bearingDeg]);

  useEffect(() => {
    fallbackRef.current = onWebGLFallback;
  }, [onWebGLFallback]);

  const modelUrls = useMemo(() => {
    const selected = vessels.slice(0, 4);
    if (selected.length === 0) {
      return ['/models/caravela.glb'];
    }
    return selected.map((v) => resolveVesselModelUrl(v));
  }, [vessels]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      fallbackRef.current?.(true);
      return;
    }

    if (!renderer.getContext()) {
      renderer.dispose();
      fallbackRef.current?.(true);
      return;
    }

    fallbackRef.current?.(false);

    const width = container.clientWidth || window.innerWidth || 800;
    const height = container.clientHeight || window.innerHeight || 600;

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(
      -width / 2,
      width / 2,
      height / 2,
      -height / 2,
      -500,
      500
    );
    camera.position.set(0, 0, 200);
    camera.lookAt(0, 0, 0);

    // Crisp maritime daylight lighting so hulls & sails read clearly over any basemap
    const hemiLight = new THREE.HemisphereLight(0xfffbeb, 0x1e3a5f, 1.35);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6dc, 1.9);
    keyLight.position.set(12, 24, 18);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.75);
    rimLight.position.set(-14, 10, -12);
    scene.add(rimLight);

    const fleetRoot = new THREE.Group();
    const tiltGroup = new THREE.Group();
    const headingGroup = new THREE.Group();
    tiltGroup.add(headingGroup);
    fleetRoot.add(tiltGroup);
    scene.add(fleetRoot);

    let isDisposed = false;
    const ships: OverlayShip[] = [];
    const loader = new GLTFLoader();
    const templateCache = new Map<string, THREE.Group>();

    const loadModels = async () => {
      const uniqueUrls = Array.from(new Set(modelUrls));
      await Promise.all(
        uniqueUrls.map(
          (url) =>
            new Promise<void>((resolve) => {
              loader.load(
                url,
                (gltf) => {
                  if (isDisposed) {
                    disposeObjectResources(gltf.scene);
                    resolve();
                    return;
                  }
                  templateCache.set(url, gltf.scene);
                  resolve();
                },
                undefined,
                () => resolve()
              );
            })
        )
      );

      if (isDisposed) return;

      if (templateCache.size === 0) {
        fallbackRef.current?.(true);
        return;
      }

      modelUrls.forEach((url, idx) => {
        const template = templateCache.get(url) ?? templateCache.values().next().value;
        if (!template) return;

        const clone = template.clone(true);
        const box = new THREE.Box3().setFromObject(clone);
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const normScale = 1.65 / maxDim;
        clone.scale.setScalar(normScale);

        const wrapper = new THREE.Group();
        wrapper.add(clone);
        wrapper.position.copy(getCompactFormationOffset(idx));
        headingGroup.add(wrapper);
        ships.push({ group: wrapper, phase: idx * 1.4 });
      });
    };

    void loadModels();

    const handleResize = () => {
      if (!container || isDisposed) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 600;
      camera.left = -w / 2;
      camera.right = w / 2;
      camera.top = h / 2;
      camera.bottom = -h / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;

    const animate = () => {
      if (isDisposed) return;
      frameId = requestAnimationFrame(animate);

      const elapsed = clock.getElapsedTime();
      const map = mapRef.current?.getMap();
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 600;

      if (!map || ships.length === 0) {
        fleetRoot.visible = false;
        renderer.render(scene, camera);
        return;
      }

      const [lng, lat] = coordRef.current;
      let projected: { x: number; y: number };
      try {
        projected = map.project([lng, lat]);
      } catch {
        fleetRoot.visible = false;
        renderer.render(scene, camera);
        return;
      }

      if (
        !Number.isFinite(projected.x) ||
        !Number.isFinite(projected.y) ||
        projected.x < -240 ||
        projected.x > w + 240 ||
        projected.y < -240 ||
        projected.y > h + 240
      ) {
        fleetRoot.visible = false;
        renderer.render(scene, camera);
        return;
      }

      fleetRoot.visible = true;
      fleetRoot.position.set(projected.x - w / 2, h / 2 - projected.y, 0);

      const zoom = map.getZoom();
      const clampedZoom = THREE.MathUtils.clamp(zoom, 1.5, 13);
      const zoomNorm = (clampedZoom - 1.5) / (13 - 1.5);
      // Progressive zoom scaling: keeps ships clearly visible when zoomed out (~10)
      // and grows smoothly toward realistic proportions as the user zooms in (up to ~46).
      const shipScale = 10 + Math.pow(zoomNorm, 1.55) * 36;
      fleetRoot.scale.setScalar(shipScale);

      const mapPitch = map.getPitch();
      const tiltFromTopDeg = THREE.MathUtils.clamp(34 + mapPitch * 0.45, 28, 72);
      tiltGroup.rotation.x = Math.PI / 2 - THREE.MathUtils.degToRad(tiltFromTopDeg);

      const screenHeadingDeg = bearingRef.current - map.getBearing();
      headingGroup.rotation.y = THREE.MathUtils.degToRad(90 - screenHeadingDeg);

      for (const ship of ships) {
        ship.group.position.y = Math.sin(elapsed * 2.4 + ship.phase) * 0.05;
        ship.group.rotation.z = Math.sin(elapsed * 1.9 + ship.phase) * 0.045;
        ship.group.rotation.x = Math.cos(elapsed * 1.5 + ship.phase) * 0.03;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();

      templateCache.forEach((sceneGroup) => disposeObjectResources(sceneGroup));
      templateCache.clear();
      disposeObjectResources(scene);

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [mapRef, modelUrls]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5]"
    />
  );
}
