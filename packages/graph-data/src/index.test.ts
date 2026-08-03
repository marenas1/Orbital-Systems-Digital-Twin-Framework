import { strict as assert } from 'node:assert';
import { eclssSeedGraph, validateEclssGraph } from './index.ts';

const report = validateEclssGraph(eclssSeedGraph);
assert.equal(report.valid, true, report.errors.join('\n'));
assert.ok(report.counts.nodes >= 25);
assert.ok(report.counts.edges >= 60);
assert.ok(report.counts.components + report.counts.resources >= 25);
assert.ok(report.counts.requirements >= 10);
assert.ok(report.counts.telemetry >= 15);
assert.ok(report.counts.failures >= 5);
assert.ok(eclssSeedGraph.nodes.every((node) => node.evidence.length > 0));
assert.ok(eclssSeedGraph.edges.every((edge) => edge.evidence.length > 0));

const duplicate = {
  ...eclssSeedGraph,
  nodes: [...eclssSeedGraph.nodes, eclssSeedGraph.nodes[0]],
};
const duplicateReport = validateEclssGraph(duplicate);
assert.equal(duplicateReport.valid, false);
assert.ok(duplicateReport.errors.some((error) => error.includes('duplicate node ID')));

const orphan = {
  ...eclssSeedGraph,
  edges: [...eclssSeedGraph.edges, { ...eclssSeedGraph.edges[0], id: 'edge-orphan-test', target: 'missing-node' }],
};
const orphanReport = validateEclssGraph(orphan);
assert.equal(orphanReport.valid, false);
assert.ok(orphanReport.errors.some((error) => error.includes('unknown endpoint')));

const unsupported = {
  ...eclssSeedGraph,
  nodes: eclssSeedGraph.nodes.map((node) => node.id === 'system-atmosphere' ? { ...node, name: 'Water Recovery System' } : node),
};
const scopeReport = validateEclssGraph(unsupported);
assert.equal(scopeReport.valid, false);
assert.ok(scopeReport.errors.some((error) => error.includes('Water Recovery')));
