import { strict as assert } from 'node:assert';
import { formatSimulationTime, formatSimulationValue } from './simulation-format';
import { impactHighlight, isHighlighted } from './impact-highlight';
import { ImpactAnalysis } from '@orbital/impact';

assert.equal(formatSimulationTime(0), '0h 0m 0s');
assert.equal(formatSimulationTime(3661), '1h 1m 1s');
assert.equal(formatSimulationValue({ value: 150, unit: 'mmHg' }), '150.00 mmHg');

const impact = ImpactAnalysis.parse({
  systemId: 'system-atmosphere',
  root: { id: 'component-oxygen-generation-assembly', name: 'OGA', entityType: 'Component', pathDepth: 0, criticality: 'critical', role: 'root', isScenarioAffected: false },
  mode: 'documented-graph',
  scenarioId: null,
  paths: [{ id: 'impact-path-test', nodeIds: ['component-oxygen-generation-assembly', 'component-oxygen-outlet'], edgeIds: ['edge-oga-oxygen-outlet'], relationships: ['CONNECTS_TO'], depth: 1, terminalNodeId: 'component-oxygen-outlet', terminalEntityType: 'Component', isScenarioAffected: false, basis: 'documented-graph' }],
  affectedNodes: [{ id: 'component-oxygen-outlet', name: 'Outlet', entityType: 'Component', pathDepth: 1, criticality: 'medium', role: 'component', isScenarioAffected: false }],
  affectedResourceIds: [],
  affectedRequirementIds: [],
  affectedTelemetryChannelIds: [],
  summary: { componentCount: 1, resourceCount: 0, requirementCount: 0, telemetryCount: 0, criticalCount: 0, maxDepthReached: 1 },
  truncated: false,
  explanation: 'Documented paths.',
  basis: 'documented-graph',
  source: 'graph',
  isSimulated: false,
});
const highlight = impactHighlight(impact);
assert.equal(isHighlighted(highlight, 'node', 'component-oxygen-generation-assembly'), true);
assert.equal(isHighlighted(highlight, 'node', 'component-oxygen-outlet'), true);
assert.equal(isHighlighted(highlight, 'edge', 'edge-oga-oxygen-outlet'), true);
assert.equal(isHighlighted(impactHighlight(null), 'edge', 'edge-oga-oxygen-outlet'), false);
