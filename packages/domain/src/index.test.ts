import { strict as assert } from 'node:assert';
import {
  Component,
  EvidenceRecord,
  GraphNode,
  NeighborhoodInput,
  TelemetryChannel,
} from './index.js';

const evidence = EvidenceRecord.parse({
  id: 'ev-1',
  title: 'ECLSS design note',
  kind: 'document',
  level: 'high',
  source: 'NASA ECLSS reference',
});

assert.equal(evidence.level, 'high');
assert.deepEqual(NeighborhoodInput.parse({ componentId: 'cmp-1' }), {
  componentId: 'cmp-1',
  depth: 1,
});
assert.throws(() =>
  Component.parse({
    kind: 'Component',
    id: 'cmp-1',
    name: 'Pump',
    subsystemId: 'eclss',
    evidence: [{ ...evidence, level: 'unknown' }],
  }),
);
assert.throws(() =>
  TelemetryChannel.parse({
    kind: 'TelemetryChannel',
    id: 'tm-1',
    name: 'Pressure',
    metric: 'pressure',
    unit: 'kPa',
    nominalRange: { min: 10, max: 1 },
  }),
);
assert.deepEqual(
  GraphNode.parse({
    id: 'cmp-1',
    label: 'Component',
    name: 'Pump',
    entityType: 'Component',
  }).evidence,
  [],
);

