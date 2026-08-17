import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const directory = dirname(fileURLToPath(import.meta.url));
const assumptionsPath = resolve(directory, 'power-budget-assumptions.json');
const auditPath = resolve(directory, 'phase-5-claim-audit.json');

const assumptions = JSON.parse(await readFile(assumptionsPath, 'utf8'));
const audit = JSON.parse(await readFile(auditPath, 'utf8'));

assert.equal(assumptions.schemaVersion, '1.0', 'unexpected assumptions schema version');
assert.equal(assumptions.assumptionsVersion, '1.0', 'unexpected assumptions document version');
assert.equal(assumptions.systemId, 'system-electrical-power', 'assumptions must target the EPS system');
assert.equal(assumptions.status, 'simulation-only', 'assumptions must be simulation-only');

const acceptedClaims = new Set(audit.acceptedDocumentedClaimIds);
const requiredCurrentEntities = new Set([
  'system-electrical-power',
  'subsystem-eps-generation',
  'component-eps-legacy-solar-array-wings',
  'component-eps-irosa-augmentation',
]);

const sourceEntityIds = new Set();
const sourceClaimIds = new Set();
for (const boundary of assumptions.modelBoundary.sourceBacked) {
  assert.match(boundary.id, /^eps-current-/i, `source boundary ${boundary.id} must be current EPS context`);
  assert.ok(Array.isArray(boundary.entityIds) && boundary.entityIds.length > 0, `${boundary.id} has no entity IDs`);
  assert.ok(Array.isArray(boundary.sourceClaimIds) && boundary.sourceClaimIds.length > 0, `${boundary.id} has no claim IDs`);
  assert.ok(Array.isArray(boundary.supportedFields) && boundary.supportedFields.length > 0, `${boundary.id} has no supported fields`);
  assert.ok(boundary.boundaryNote, `${boundary.id} has no boundary note`);
  for (const entityId of boundary.entityIds) sourceEntityIds.add(entityId);
  for (const claimId of boundary.sourceClaimIds) {
    assert.ok(acceptedClaims.has(claimId), `${boundary.id} references an unaccepted claim ${claimId}`);
    sourceClaimIds.add(claimId);
  }
}
for (const entityId of requiredCurrentEntities) assert.ok(sourceEntityIds.has(entityId), `missing current entity reference ${entityId}`);
for (const claimId of sourceClaimIds) assert.match(claimId, /^eps-current-/, `source boundary claim ${claimId} is not current context`);

const assumptionByPath = new Map();
for (const [groupId, group] of Object.entries(assumptions.assumptions)) {
  assert.ok(group && typeof group === 'object' && !Array.isArray(group), `${groupId} must be an assumption group`);
  for (const [parameterId, parameter] of Object.entries(group)) {
    const path = `${groupId}.${parameterId}`;
    assert.ok(parameter && typeof parameter === 'object' && !Array.isArray(parameter), `${path} must be an assumption object`);
    assert.ok(parameter.name, `${path} has no name`);
    assert.equal(typeof parameter.value, 'number', `${path} value must be numeric`);
    assert.ok(Number.isFinite(parameter.value), `${path} value must be finite`);
    assert.equal(parameter.source, 'simulation-assumption', `${path} must use source: simulation-assumption`);
    assert.ok(typeof parameter.rationale === 'string' && parameter.rationale.length > 0, `${path} has no rationale`);
    assert.ok(Array.isArray(parameter.usedBy) && parameter.usedBy.length > 0, `${path} has no simulator usage mapping`);
    assert.ok(parameter.constraints && parameter.constraints.finite === true, `${path} must declare finite validation`);
    const { minimum, maximum, exclusiveMinimum } = parameter.constraints;
    if (minimum !== undefined) {
      assert.ok(Number.isFinite(minimum), `${path} minimum must be finite`);
      assert.ok(exclusiveMinimum ? parameter.value > minimum : parameter.value >= minimum, `${path} violates minimum bound`);
    }
    if (maximum !== undefined) {
      assert.ok(Number.isFinite(maximum), `${path} maximum must be finite`);
      assert.ok(parameter.value <= maximum, `${path} violates maximum bound`);
    }
    if (parameter.value === 0) assert.equal(parameter.allowZero, true, `${path} must opt into zero explicitly`);
    assumptionByPath.set(path, parameter);
  }
}

assert.ok(Array.isArray(assumptions.scenarios) && assumptions.scenarios.length === 4, 'expected four EPS power-budget scenarios');
const scenarioIds = new Set();
for (const scenario of assumptions.scenarios) {
  assert.ok(scenario.id && scenario.name && scenario.description, 'scenario metadata is incomplete');
  assert.ok(!scenarioIds.has(scenario.id), `duplicate scenario ${scenario.id}`);
  scenarioIds.add(scenario.id);
  for (const path of [...scenario.overlayAssumptionIds, ...scenario.limitAssumptionIds]) {
    assert.ok(assumptionByPath.has(path), `${scenario.id} references unknown assumption ${path}`);
  }
  for (const entityId of scenario.affectedEntityIds ?? []) {
    assert.ok(requiredCurrentEntities.has(entityId), `${scenario.id} affects an entity outside the current EPS boundary: ${entityId}`);
  }
}

assert.equal(assumptions.provenancePolicy.simulatedOperationalValues.includes('source: simulation'), true, 'simulation provenance policy is incomplete');
assert.equal(assumptions.provenancePolicy.simulatedOperationalValues.includes('isSimulated: true'), true, 'simulation provenance flag is incomplete');
assert.equal(assumptions.provenancePolicy.calibration.includes('NASA measurement'), true, 'calibration disclaimer is incomplete');
console.log(`Validated ${assumptionByPath.size} EPS power-budget assumptions, ${scenarioIds.size} scenarios, and ${sourceClaimIds.size} current source claims.`);
