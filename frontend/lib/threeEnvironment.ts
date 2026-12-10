import * as THREE from 'three';

export type SkyTimeOfDay = 'day' | 'night';

export interface NauticalEnvironmentOptions {
  /** Radius of the sky dome and half-extent of the ocean plane. */
  radius?: number;
  /** Initial lighting and sky preset. */
  initialMode?: SkyTimeOfDay;
  /** Whether to show a subtle waterline reference grid. */
  showGrid?: boolean;
  /** Scale of the waterline reference grid. */
  gridSize?: number;
}

export interface NauticalEnvironmentHandle {
  setTimeOfDay: (mode: SkyTimeOfDay) => void;
  update: (elapsedSeconds: number, wavesEnabled: boolean) => void;
  dispose: () => void;
}

const SKY_VERTEX_SHADER = `
  varying vec3 vWorldDirection;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldDirection = normalize(worldPosition.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const SKY_FRAGMENT_SHADER = `
  uniform vec3 uTopColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uGlowStrength;
  varying vec3 vWorldDirection;

  void main() {
    float h = clamp(normalize(vWorldDirection).y, 0.0, 1.0);
    vec3 sky = mix(uHorizonColor, uTopColor, pow(h, 0.58));

    float sunDot = max(dot(normalize(vWorldDirection), normalize(uSunDir)), 0.0);
    float halo = pow(sunDot, 28.0) * uGlowStrength;
    sky += uSunColor * halo;

    gl_FragColor = vec4(sky, 1.0);
  }
`;

const DAY_PALETTE = {
  background: 0x9bd2f2,
  fog: 0xbfe6ff,
  skyTop: 0x2563eb,
  skyHorizon: 0xcbeafe,
  sunColor: 0xfff5cc,
  glowStrength: 0.45,
  celestialColor: 0xfff7d6,
  oceanColor: 0x0e527c,
  oceanEmissive: 0x051c2e,
  hemiSky: 0xe0f2fe,
  hemiGround: 0x1e3a5f,
  hemiIntensity: 1.55,
  mainLightColor: 0xfff1d6,
  mainLightIntensity: 2.55,
  mainLightPos: new THREE.Vector3(14, 20, 14),
  rimLightColor: 0x93c5fd,
  rimLightIntensity: 0.95,
  starOpacity: 0.0,
};

const NIGHT_PALETTE = {
  background: 0x050c1a,
  fog: 0x0a172b,
  skyTop: 0x020617,
  skyHorizon: 0x102342,
  sunColor: 0xcbd5e1,
  glowStrength: 0.25,
  celestialColor: 0xe2e8f0,
  oceanColor: 0x071e36,
  oceanEmissive: 0x020914,
  hemiSky: 0x3b5998,
  hemiGround: 0x0b1120,
  hemiIntensity: 0.85,
  mainLightColor: 0xcbd5e1,
  mainLightIntensity: 1.45,
  mainLightPos: new THREE.Vector3(-12, 18, -12),
  rimLightColor: 0x38bdf8,
  rimLightIntensity: 0.65,
  starOpacity: 0.88,
};

/**
 * Builds a shared nautical sky dome, starfield, sun/moon disc, animated ocean plane,
 * and day/night lighting rig inside an imperative Three.js scene.
 */
export function createNauticalEnvironment(
  scene: THREE.Scene,
  options: NauticalEnvironmentOptions = {}
): NauticalEnvironmentHandle {
  const radius = options.radius ?? 55;
  const initialMode = options.initialMode ?? 'day';
  const showGrid = options.showGrid ?? true;
  const gridSize = options.gridSize ?? Math.min(44, Math.round(radius * 0.8));

  const envGroup = new THREE.Group();
  scene.add(envGroup);

  const sunDirection = new THREE.Vector3(0.52, 0.44, -0.73).normalize();

  // 1. Sky Dome
  const skyGeo = new THREE.SphereGeometry(radius, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(DAY_PALETTE.skyTop) },
      uHorizonColor: { value: new THREE.Color(DAY_PALETTE.skyHorizon) },
      uSunDir: { value: sunDirection.clone() },
      uSunColor: { value: new THREE.Color(DAY_PALETTE.sunColor) },
      uGlowStrength: { value: DAY_PALETTE.glowStrength },
    },
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  envGroup.add(skyDome);

  // 2. Celestial Body (Sun / Moon)
  const celestialGeo = new THREE.SphereGeometry(Math.max(1.2, radius * 0.032), 16, 16);
  const celestialMat = new THREE.MeshBasicMaterial({
    color: DAY_PALETTE.celestialColor,
    fog: false,
  });
  const celestialMesh = new THREE.Mesh(celestialGeo, celestialMat);
  celestialMesh.position.copy(sunDirection).multiplyScalar(radius * 0.86);
  envGroup.add(celestialMesh);

  // 3. Starfield (visible at night)
  const starCount = 420;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.08 + Math.random() * 0.92);
    const r = radius * 0.88;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe2e8f0,
    size: Math.max(0.25, radius * 0.008),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const starField = new THREE.Points(starGeo, starMat);
  envGroup.add(starField);

  // 4. Animated Ocean Surface at y = 0
  const oceanGeo = new THREE.PlaneGeometry(radius * 2, radius * 2, 42, 42);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: DAY_PALETTE.oceanColor,
    emissive: DAY_PALETTE.oceanEmissive,
    transparent: true,
    opacity: 0.88,
    roughness: 0.24,
    metalness: 0.18,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.y = 0;
  envGroup.add(oceanMesh);

  const posAttr = oceanGeo.attributes.position as THREE.BufferAttribute;
  const vertexCount = posAttr.count;

  // 5. Optional subtle waterline grid
  let gridHelper: THREE.GridHelper | null = null;
  if (showGrid) {
    gridHelper = new THREE.GridHelper(gridSize, Math.min(44, gridSize), 0xd97706, 0x334155);
    gridHelper.position.y = 0.015;
    const gridMat = gridHelper.material;
    if (Array.isArray(gridMat)) {
      gridMat.forEach((m) => {
        m.transparent = true;
        m.opacity = 0.22;
      });
    } else {
      gridMat.transparent = true;
      gridMat.opacity = 0.22;
    }
    envGroup.add(gridHelper);
  }

  // 6. Lighting Rig
  const hemiLight = new THREE.HemisphereLight(
    DAY_PALETTE.hemiSky,
    DAY_PALETTE.hemiGround,
    DAY_PALETTE.hemiIntensity
  );
  envGroup.add(hemiLight);

  const mainLight = new THREE.DirectionalLight(
    DAY_PALETTE.mainLightColor,
    DAY_PALETTE.mainLightIntensity
  );
  mainLight.position.copy(DAY_PALETTE.mainLightPos);
  envGroup.add(mainLight);

  const rimLight = new THREE.DirectionalLight(
    DAY_PALETTE.rimLightColor,
    DAY_PALETTE.rimLightIntensity
  );
  rimLight.position.set(-14, 7, -14);
  envGroup.add(rimLight);

  const setTimeOfDay = (mode: SkyTimeOfDay) => {
    const p = mode === 'night' ? NIGHT_PALETTE : DAY_PALETTE;
    scene.background = new THREE.Color(p.background);
    scene.fog = new THREE.Fog(p.fog, radius * 0.42, radius * 1.15);

    skyMat.uniforms.uTopColor.value.setHex(p.skyTop);
    skyMat.uniforms.uHorizonColor.value.setHex(p.skyHorizon);
    skyMat.uniforms.uSunColor.value.setHex(p.sunColor);
    skyMat.uniforms.uGlowStrength.value = p.glowStrength;

    celestialMat.color.setHex(p.celestialColor);
    starMat.opacity = p.starOpacity;

    oceanMat.color.setHex(p.oceanColor);
    oceanMat.emissive.setHex(p.oceanEmissive);

    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;

    mainLight.color.setHex(p.mainLightColor);
    mainLight.intensity = p.mainLightIntensity;
    mainLight.position.copy(p.mainLightPos);

    rimLight.color.setHex(p.rimLightColor);
    rimLight.intensity = p.rimLightIntensity;
  };

  setTimeOfDay(initialMode);

  let wasFlat = false;

  const update = (elapsedSeconds: number, wavesEnabled: boolean) => {
    if (wavesEnabled) {
      wasFlat = false;
      for (let i = 0; i < vertexCount; i++) {
        const x = posAttr.getX(i);
        const y = posAttr.getY(i);
        const z =
          Math.sin(x * 0.42 + elapsedSeconds * 1.35) * 0.045 +
          Math.cos(y * 0.52 + elapsedSeconds * 1.05) * 0.035;
        posAttr.setZ(i, z);
      }
      posAttr.needsUpdate = true;
      oceanGeo.computeVertexNormals();
    } else if (!wasFlat) {
      wasFlat = true;
      for (let i = 0; i < vertexCount; i++) {
        posAttr.setZ(i, 0);
      }
      posAttr.needsUpdate = true;
      oceanGeo.computeVertexNormals();
    }
  };

  const dispose = () => {
    scene.remove(envGroup);
    skyGeo.dispose();
    skyMat.dispose();
    celestialGeo.dispose();
    celestialMat.dispose();
    starGeo.dispose();
    starMat.dispose();
    oceanGeo.dispose();
    oceanMat.dispose();
    if (gridHelper) {
      gridHelper.geometry.dispose();
      const gm = gridHelper.material;
      if (Array.isArray(gm)) gm.forEach((m) => m.dispose());
      else gm.dispose();
    }
  };

  return {
    setTimeOfDay,
    update,
    dispose,
  };
}
