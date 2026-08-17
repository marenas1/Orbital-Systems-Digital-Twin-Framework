import { useLoader } from '@react-three/fiber';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { stationAssetManifest } from '@orbital/station-context';

/** Public path for the decoder files checked in under apps/web/public. */
export const DRACO_DECODER_PATH = '/assets/draco/';

/** Public URL used by both the preload and the station scene. */
export const stationAssetUrl = `/${stationAssetManifest.filePath}`;

/**
 * Keep loader configuration in one place so the R3F cache can reuse a
 * background preload when the user opens the station route.
 */
export function configureStationLoader(loader: GLTFLoader): void {
  const draco = new DRACOLoader();
  draco.setDecoderPath(DRACO_DECODER_PATH);
  // The NASA IGOAL GLB is Draco-compressed and carries many vertex
  // attributes. Keep the decoder configuration explicit so the loader does
  // not depend on browser-specific defaults.
  draco.setDecoderConfig({ type: 'wasm' });
  loader.setDRACOLoader(draco);
}

/** Start a cached GLTF load without mounting a WebGL canvas. */
export function preloadStationAsset(): void {
  if (stationAssetManifest.kind !== 'approved-asset') return;
  useLoader.preload(GLTFLoader, stationAssetUrl, configureStationLoader);
}
