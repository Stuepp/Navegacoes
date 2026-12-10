import { setWorkerUrl } from 'maplibre-gl';

if (typeof window !== 'undefined') {
  const workerUrl = `${window.location.origin}/maplibre-gl-worker.mjs`;
  setWorkerUrl(workerUrl);
}

export { setWorkerUrl };
