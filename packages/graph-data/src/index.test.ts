import { strict as assert } from 'node:assert';
import {
  eclssSeedGraph,
  validateEclssGraph,
  epsSeedGraph,
  epsCurrentGraph,
  validateEpsGraph,
  approvedEpsClaimIds,
} from './index.ts';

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

const epsReport = validateEpsGraph(epsSeedGraph);
assert.equal(epsReport.valid, true, epsReport.errors.join('\n'));
assert.ok(epsReport.counts.nodes >= 20);
assert.ok(epsReport.counts.edges >= 30);
assert.ok(epsSeedGraph.nodes.every((node) => node.properties.truthClass));
assert.ok(epsSeedGraph.edges.every((edge) => edge.properties.truthClass));
assert.ok(epsSeedGraph.nodes.every((node) => node.truthClass));
assert.ok(epsSeedGraph.edges.every((edge) => edge.truthClass));
assert.ok(epsCurrentGraph.nodes.every((node) => node.properties.applicability === 'current'));
assert.ok(!epsCurrentGraph.nodes.some((node) => node.properties.applicability === 'historical'));

const epsDuplicate = { ...epsSeedGraph, nodes: [...epsSeedGraph.nodes, epsSeedGraph.nodes[0]] };
const epsDuplicateReport = validateEpsGraph(epsDuplicate);
assert.equal(epsDuplicateReport.valid, false);
assert.ok(epsDuplicateReport.errors.some((error) => error.includes('duplicate EPS node ID')));

const epsOrphan = {
  ...epsSeedGraph,
  edges: [...epsSeedGraph.edges, { ...epsSeedGraph.edges[0], id: 'edge-eps-orphan-test', target: 'missing-eps-node' }],
};
const epsOrphanReport = validateEpsGraph(epsOrphan);
assert.equal(epsOrphanReport.valid, false);
assert.ok(epsOrphanReport.errors.some((error) => error.includes('unknown endpoint')));

const epsInvalidApplicability = {
  ...epsSeedGraph,
  nodes: epsSeedGraph.nodes.map((node) => node.id === 'system-electrical-power'
    ? { ...node, properties: { ...node.properties, applicability: 'live-now' } }
    : node),
};
const epsApplicabilityReport = validateEpsGraph(epsInvalidApplicability);
assert.equal(epsApplicabilityReport.valid, false);
assert.ok(epsApplicabilityReport.errors.some((error) => error.includes('invalid applicability')));

const epsUnreferencedClaim = {
  ...epsSeedGraph,
  nodes: epsSeedGraph.nodes.map((node) => node.id === 'component-eps-module-rack-context'
    ? { ...node, properties: { ...node.properties, sourceClaimIds: [] } }
    : node),
  edges: epsSeedGraph.edges.map((edge) => edge.id === 'edge-eps-pmad-module-context'
    ? { ...edge, properties: { ...edge.properties, sourceClaimIds: [] } }
    : edge),
};
const epsClaimReport = validateEpsGraph(epsUnreferencedClaim);
assert.equal(epsClaimReport.valid, false);
assert.ok(epsClaimReport.errors.some((error) => error.includes(`unreferenced EPS claim: ${approvedEpsClaimIds[10]}`)));
