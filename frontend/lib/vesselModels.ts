export interface ModelResolvable {
  model_3d?: string | null;
  name?: string | null;
  vessel_class?: {
    name?: string | null;
    model_3d?: string | null;
  } | null;
}

const LEGACY_MODEL_ALIASES: Record<string, string> = {
  '/models/caravel.glb': '/models/berrio.glb',
  'models/caravel.glb': '/models/berrio.glb',
};

function normalizeModelPath(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return LEGACY_MODEL_ALIASES[trimmed] ?? trimmed;
}

/**
 * Resolves the 3D GLB/GLTF model URL for a vessel, vessel class, or raw path string.
 * Automatically upgrades legacy `/models/caravel.glb` references (including cached
 * localStorage entries or older DB seed rows) to `/models/berrio.glb`.
 */
export function resolveVesselModelUrl(target?: ModelResolvable | string | null): string {
  if (!target) return '/models/nau.glb';

  if (typeof target === 'string') {
    return normalizeModelPath(target) ?? '/models/nau.glb';
  }

  const directUrl =
    normalizeModelPath(target.model_3d) ??
    normalizeModelPath(target.vessel_class?.model_3d);

  if (directUrl) return directUrl;

  const label = `${target.vessel_class?.name ?? ''} ${target.name ?? ''}`.toLowerCase();
  if (label.includes('caravel') || label.includes('bérrio') || label.includes('berrio')) {
    return '/models/berrio.glb';
  }

  return '/models/nau.glb';
}
