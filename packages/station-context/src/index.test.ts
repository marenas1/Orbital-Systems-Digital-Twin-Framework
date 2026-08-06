import { strict as assert } from 'node:assert';
import {
  StationAssetManifest,
  atmosphereHotspots,
  filterHotspots,
  highlightedHotspots,
  resolveHotspotByEntity,
  stationAssetManifest,
  validateHotspotCatalog,
  visibleHotspots,
} from './index.js';

assert.equal(StationAssetManifest.safeParse(stationAssetManifest).success, true);
assert.equal(stationAssetManifest.kind, 'approved-asset');
assert.equal(stationAssetManifest.filePath, 'assets/station/iss-stationary.glb');
assert.equal(stationAssetManifest.sha256, '26dba905b4b7555edbcb0c5f5a61b5c18659f5166076ab27dbb0e64025759fca');
assert.equal(resolveHotspotByEntity('component-oxygen-generation-assembly')?.id, 'hotspot-oxygen-generation-assembly');
assert.deepEqual(filterHotspots('subsystem-atmosphere-control-supply').map((item) => item.id), [
  'hotspot-atmosphere-system',
  'hotspot-atmosphere-control-supply',
  'hotspot-oxygen-generation-assembly',
  'hotspot-cabin-pressure-control',
]);
assert.equal(highlightedHotspots(['component-air-quality-monitor']).length, 1);
assert.equal(visibleHotspots(['subsystem-atmosphere-revitalization']).every((item) => item.subsystemId === 'subsystem-atmosphere-revitalization'), true);
assert.equal(validateHotspotCatalog(atmosphereHotspots).valid, true);
assert.equal(validateHotspotCatalog([...atmosphereHotspots, atmosphereHotspots[0]]).valid, false);
assert.equal(StationAssetManifest.safeParse({ ...stationAssetManifest, filePath: '../station.glb' }).success, false);
assert.equal(StationAssetManifest.safeParse({ ...stationAssetManifest, sourceUri: undefined, sha256: undefined }).success, false);
assert.throws(() => filterHotspots('subsystem-unknown'));
