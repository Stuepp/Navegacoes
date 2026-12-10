import { describe, expect, it } from 'vitest';
import { resolveVesselModelUrl } from '../vesselModels';

describe('resolveVesselModelUrl', () => {
  it('returns default nau.glb when target is null or undefined', () => {
    expect(resolveVesselModelUrl(null)).toBe('/models/nau.glb');
    expect(resolveVesselModelUrl(undefined)).toBe('/models/nau.glb');
  });

  it('upgrades legacy caravel.glb paths to berrio.glb', () => {
    expect(resolveVesselModelUrl('/models/caravel.glb')).toBe('/models/berrio.glb');
    expect(resolveVesselModelUrl('models/caravel.glb')).toBe('/models/berrio.glb');
    expect(
      resolveVesselModelUrl({ model_3d: '/models/caravel.glb', name: 'Bérrio' })
    ).toBe('/models/berrio.glb');
  });

  it('resolves direct vessel or vessel_class model_3d paths', () => {
    expect(
      resolveVesselModelUrl({ model_3d: '/models/custom.glb' })
    ).toBe('/models/custom.glb');
    expect(
      resolveVesselModelUrl({
        model_3d: '   ',
        vessel_class: { model_3d: '/models/nau.glb', name: 'Nau' },
      })
    ).toBe('/models/nau.glb');
  });

  it('infers berrio.glb from caravel/berrio names when model_3d is missing', () => {
    expect(resolveVesselModelUrl({ name: 'Caravela Bérrio' })).toBe('/models/berrio.glb');
    expect(
      resolveVesselModelUrl({ vessel_class: { name: 'Caravel' } })
    ).toBe('/models/berrio.glb');
  });
});
