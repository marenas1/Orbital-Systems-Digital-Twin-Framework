import { strict as assert } from 'node:assert';
import {
  StationAssetManifest,
  atmosphereHotspots,
  currentPowerLandmarkCatalog,
  filterHotspots,
  filterPowerLandmarks,
  highlightedHotspots,
  powerLandmarkCatalog,
  resolveHotspotByEntity,
  stationAssetManifest,
  validateHotspotCatalog,
  validatePowerLandmarkCatalog,
  visibleHotspots,
} from './index.js';

assert.equal(StationAssetManifest.safeParse(stationAssetManifest).success, true);
assert.equal(stationAssetManifest.kind, 'approved-asset');
assert.equal(stationAssetManifest.filePath, 'assets/station/iss-igoal.glb');
assert.equal(stationAssetManifest.sha256, '3b03742fb55f2a495c4a72aaa2cb175aaeff5ee38f4f42b95f92083e30a464ef');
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
assert.equal(validateHotspotCatalog(powerLandmarkCatalog).valid, true);
assert.equal(validatePowerLandmarkCatalog(powerLandmarkCatalog).valid, true);
assert.ok(powerLandmarkCatalog.length >= 4);
assert.ok(powerLandmarkCatalog.every((item) => item.truthClass === 'illustrative' && item.applicability));
assert.equal(filterPowerLandmarks('subsystem-eps-generation').length, 3);
assert.deepEqual(powerLandmarkCatalog.find((item) => item.entityId === 'component-eps-legacy-solar-array-wings')?.position, [1.85, -0.62, 4.35]);
assert.deepEqual(powerLandmarkCatalog.find((item) => item.entityId === 'component-eps-irosa-augmentation')?.position, [1.85, 0.34, 4.35]);
assert.ok(powerLandmarkCatalog.some((item) => item.label.includes('Historical')));
assert.ok(currentPowerLandmarkCatalog.length > 0);
assert.ok(currentPowerLandmarkCatalog.every((item) => item.applicability === 'current'));
assert.ok(!currentPowerLandmarkCatalog.some((item) => item.label.includes('Historical')));
assert.equal(validateHotspotCatalog([...atmosphereHotspots, atmosphereHotspots[0]]).valid, false);
assert.equal(StationAssetManifest.safeParse({ ...stationAssetManifest, filePath: '../station.glb' }).success, false);
assert.equal(StationAssetManifest.safeParse({ ...stationAssetManifest, sourceUri: undefined, sha256: undefined }).success, false);
assert.throws(() => filterHotspots('subsystem-unknown'));
