import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { assetBadge } from '../components/StationExplorer';
import { StationAssetManifest, stationAssetManifest } from '@orbital/station-context';

assert.equal(assetBadge('project-proxy', 'ready'), 'Project proxy · illustrative');
assert.equal(assetBadge('approved-asset', 'ready'), 'NASA viewer asset');
assert.equal(assetBadge('approved-asset', 'loading'), 'Loading asset…');
assert.equal(assetBadge('approved-asset', 'unavailable'), 'Asset unavailable');
assert.equal(assetBadge('approved-asset', 'error'), 'Asset error');
assert.equal(StationAssetManifest.parse(stationAssetManifest).kind, 'approved-asset');
assert.equal(stationAssetManifest.filePath, 'assets/station/iss-stationary.glb');
const proxyMarker = JSON.parse(readFileSync(new URL('../public/assets/station-proxy.json', import.meta.url), 'utf8')) as { notAnIssModel?: boolean };
assert.equal(proxyMarker.notAnIssModel, true);
