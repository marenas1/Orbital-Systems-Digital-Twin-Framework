import type { GraphEdge, GraphNode, GraphSnapshot, EvidenceRecord } from '@orbital/domain';
import {
  DomainId,
  EvidenceRecord as EvidenceRecordSchema,
  GraphEdge as GraphEdgeSchema,
  GraphNode as GraphNodeSchema,
  GraphSnapshot as GraphSnapshotSchema,
  RelationshipType,
} from '@orbital/domain';

const retrievedAt = '2026-08-03T00:00:00.000Z';

/**
 * Evidence is deliberately source-level and claim-locatable.  A source record
 * is not treated as support for unrelated facts; each use below carries a
 * claim ID and locator in the evidence excerpt/locator fields.
 */
export const evidenceRegistry: EvidenceRecord[] = [
  evidence('evidence-atmosphere-overview', 'ECLS Overview of Events 2023', 'document', 'high', 'NASA / International Conference on Environmental Systems', 'https://ntrs.nasa.gov/api/citations/20240005249/downloads/ICES-2024-141%20ECLS%20Overview%20of%20Events%202023%20Final.pdf', 'p. 2, §A; p. 6, §B.1', 'Approved claims atm-overview-001 through atm-overview-006.'),
  evidence('evidence-ssp-51721', 'ISS Safety Requirements Document (SSP 51721 Baseline)', 'document', 'high', 'NASA International Space Station Program', 'https://ntrs.nasa.gov/citations/20210009936', 'pp. 3-7', 'Approved claims atm-ssp-001 through atm-ssp-005.'),
  evidence('evidence-air-architecture', 'ECLSS Air Architecture Overview', 'document', 'high', 'NASA / International Conference on Environmental Systems', 'https://ntrs.nasa.gov/citations/20240006358', 'p. 2-3', 'Approved claims atm-air-001 through atm-air-006.'),
  evidence('evidence-cabin-quality', 'Cabin Atmosphere Quality Standards and Control Loads', 'document', 'high', 'NASA Marshall Space Flight Center', 'https://ntrs.nasa.gov/archive/nasa/casi.ntrs.nasa.gov/20190030376.pdf', 'pp. 2-4, 10', 'Approved claims atm-cabin-001 through atm-cabin-006.'),
  evidence('evidence-cdra-operations', 'ISS CDRA On-orbit Operations and Performance', 'document', 'high', 'NASA Johnson Space Center', 'https://ntrs.nasa.gov/api/citations/20130000838/downloads/20130000838.pdf', 'p. 1', 'Approved claims atm-cdra-001 and atm-cdra-002; historical operational context.'),
  evidence('evidence-oga-status', 'Status of the Advanced Oxygen Generation Assembly', 'document', 'high', 'NASA Marshall Space Flight Center / NASA Johnson Space Center', 'https://ntrs.nasa.gov/citations/20240006776', 'pp. 1-3', 'Approved claims atm-oga-001 through atm-oga-004; proposed upgrade is not current hardware.'),
  evidence('evidence-oxygen-recovery', 'Electrochemical Hydrogen Separator Evaluation', 'document', 'medium', 'NASA / International Conference on Environmental Systems', 'https://ntrs.nasa.gov/citations/20240006109', 'pp. 1-2', 'Approved claims atm-recovery-001 through atm-recovery-003.'),
  evidence('evidence-human-standard', 'NASA-STD-3001 Volume 2', 'document', 'high', 'NASA', 'https://www.nasa.gov/reference/nasa-std-3001v2/', '§§ 5.1-5.6', 'Approved claims atm-std-001 through atm-std-010.'),
  evidence('evidence-jsc-20584', 'Spacecraft Maximum Allowable Concentrations for Airborne Contaminants (JSC-20584)', 'document', 'high', 'NASA Johnson Space Center', 'https://standards.nasa.gov/standard/JSC/JSC-20584', 'pp. 5-7', 'Approved claims atm-jsc-001 through atm-jsc-003.'),
  evidence('evidence-project-assumption', 'Orbital Twin project assumption register', 'operator-note', 'low', 'Orbital Systems Digital Twin Framework', undefined, 'assumption: topology is illustrative where approved sources define a function but not a part-level connection', 'Assumptions are never presented as NASA facts.'),
  evidence('evidence-simulated-telemetry', 'Phase 1 simulated telemetry marker', 'simulation', 'low', 'Orbital Systems Digital Twin Framework', undefined, 'simulation-only nominal range for Phase 2 seed compatibility', 'Values are illustrative and must not be interpreted as live ISS telemetry.'),
];

function evidence(
  id: string,
  title: string,
  kind: EvidenceRecord['kind'],
  level: EvidenceRecord['level'],
  source: string,
  uri: string | undefined,
  locator: string,
  excerpt: string,
): EvidenceRecord {
  return EvidenceRecordSchema.parse({ id, title, kind, level, source, uri, locator, excerpt, retrievedAt });
}

const byEvidenceId = new Map(evidenceRegistry.map((record) => [record.id, record]));
const ev = (...ids: string[]): EvidenceRecord[] => ids.map((id) => byEvidenceId.get(id)).filter((record): record is EvidenceRecord => Boolean(record));

type NodeInput = Omit<GraphNode, 'evidence' | 'properties'> & { evidence?: EvidenceRecord[]; properties?: Record<string, unknown> };

function node(input: NodeInput): GraphNode {
  return GraphNodeSchema.parse({ ...input, evidence: input.evidence ?? ev('evidence-project-assumption'), properties: input.properties ?? {} });
}

function component(
  id: string,
  name: string,
  subsystemId: string,
  evidence: EvidenceRecord[],
  properties: Record<string, unknown> = {},
): GraphNode {
  return node({
    id,
    label: 'Component',
    name,
    entityType: 'Component',
    evidence,
    properties: { subsystemId, criticality: 'high', lifecycleStatus: 'current', ...properties },
  });
}

function resource(
  id: string,
  name: string,
  unit: string,
  resourceType: 'consumable' | 'capacity' | 'environmental',
  evidence: EvidenceRecord[],
  properties: Record<string, unknown> = {},
): GraphNode {
  const subsystemId = /oxygen|nitrogen|hydrogen|cabin|oga/i.test(id) ? ACS : AR;
  return node({ id, label: 'Resource', name, entityType: 'Resource', evidence, properties: { unit, resourceType, subsystemId, ...properties } });
}

function requirement(id: string, name: string, statement: string, evidence: EvidenceRecord[], properties: Record<string, unknown> = {}): GraphNode {
  return node({
    id,
    label: 'Requirement',
    name,
    entityType: 'Requirement',
    evidence,
    properties: { priority: 'high', status: 'active', verificationStatus: 'unverified', statement, ...properties },
  });
}

function telemetry(id: string, name: string, metric: string, unit: string, min: number, max: number, evidence: EvidenceRecord[], properties: Record<string, unknown> = {}): GraphNode {
  return node({
    id,
    label: 'TelemetryChannel',
    name,
    entityType: 'TelemetryChannel',
    evidence,
    properties: { metric, unit, nominalRange: { min, max }, cadenceSeconds: 60, isSimulated: true, ...properties },
  });
}

function failure(id: string, name: string, trigger: string, effects: string[], evidence: EvidenceRecord[], properties: Record<string, unknown> = {}): GraphNode {
  return node({
    id,
    label: 'FailureScenario',
    name,
    entityType: 'FailureScenario',
    evidence,
    properties: { trigger, effects, mitigations: [], severity: 'high', mitigationReferences: [], ...properties },
  });
}

const ACS = 'subsystem-atmosphere-control-supply';
const AR = 'subsystem-atmosphere-revitalization';

export const eclssNodes: GraphNode[] = [
  node({ id: 'system-atmosphere', label: 'System', name: 'Atmosphere System', entityType: 'System', evidence: ev('evidence-atmosphere-overview', 'evidence-ssp-51721'), properties: { scope: 'Atmosphere Control and Supply + Atmosphere Revitalization', excludedAreas: ['Water Recovery and Management', 'Thermal and Humidity Control hardware', 'Fire Detection and Suppression hardware', 'Propulsion'], sourceClaimIds: ['atm-ssp-002', 'atm-ssp-004', 'atm-ssp-005', 'atm-air-001', 'atm-air-002', 'atm-std-006', 'atm-std-007'] } }),
  node({ id: ACS, label: 'Subsystem', name: 'Atmosphere Control and Supply', entityType: 'Subsystem', evidence: ev('evidence-atmosphere-overview', 'evidence-ssp-51721'), properties: { systemId: 'system-atmosphere', sourceClaimIds: ['atm-overview-002', 'atm-ssp-001', 'atm-ssp-003'] } }),
  node({ id: AR, label: 'Subsystem', name: 'Atmosphere Revitalization', entityType: 'Subsystem', evidence: ev('evidence-atmosphere-overview', 'evidence-air-architecture', 'evidence-cabin-quality'), properties: { systemId: 'system-atmosphere', sourceClaimIds: ['atm-overview-003', 'atm-overview-004', 'atm-air-002', 'atm-air-006', 'atm-cabin-001', 'atm-cabin-004'] } }),

  // Atmosphere Control and Supply components.
  component('component-cabin-pressure-control-assembly', 'Cabin Pressure Control Assembly', ACS, ev('evidence-atmosphere-overview', 'evidence-ssp-51721'), { criticality: 'critical', sourceClaimIds: ['atm-overview-002', 'atm-ssp-003'] }),
  component('component-overpressure-relief-valve', 'Overpressure Relief Valve', ACS, ev('evidence-atmosphere-overview', 'evidence-ssp-51721'), { criticality: 'critical', sourceClaimIds: ['atm-overview-002', 'atm-ssp-003'] }),
  component('component-pressure-equalization-interface', 'Pressure Equalization Interface', ACS, ev('evidence-atmosphere-overview'), { sourceClaimIds: ['atm-overview-002'] }),
  component('component-rapid-depressurization-detector', 'Rapid Depressurization Detector', ACS, ev('evidence-atmosphere-overview', 'evidence-ssp-51721'), { criticality: 'critical', sourceClaimIds: ['atm-overview-002', 'atm-ssp-001'] }),
  component('component-nitrogen-supply-manifold', 'Nitrogen Supply Manifold', ACS, ev('evidence-atmosphere-overview'), { sourceClaimIds: ['atm-overview-002'] }),
  component('component-oxygen-supply-manifold', 'Oxygen Supply Manifold', ACS, ev('evidence-atmosphere-overview'), { sourceClaimIds: ['atm-overview-002'] }),
  component('component-nitrogen-high-pressure-tank', 'Nitrogen High-Pressure Tank', ACS, ev('evidence-atmosphere-overview'), { sourceClaimIds: ['atm-overview-002'] }),
  component('component-oxygen-high-pressure-tank', 'Oxygen High-Pressure Tank', ACS, ev('evidence-atmosphere-overview'), { sourceClaimIds: ['atm-overview-002'] }),
  component('component-nors-resupply-interface', 'NORS Resupply Interface', ACS, ev('evidence-atmosphere-overview'), { sourceClaimIds: ['atm-overview-002'] }),
  component('component-oxygen-generation-assembly', 'Oxygen Generation Assembly', ACS, ev('evidence-oga-status', 'evidence-atmosphere-overview'), { criticality: 'critical', sourceClaimIds: ['atm-oga-001', 'atm-oga-002', 'atm-oga-003'] }),
  component('component-oxygen-outlet', 'Oxygen Outlet', ACS, ev('evidence-oga-status'), { sourceClaimIds: ['atm-oga-002'] }),
  component('component-hydrogen-outlet', 'Hydrogen Outlet', ACS, ev('evidence-oga-status', 'evidence-oxygen-recovery'), { sourceClaimIds: ['atm-oga-002', 'atm-oga-003'] }),

  // Atmosphere Revitalization components. Proposed technologies are explicit.
  component('component-carbon-dioxide-removal-assembly', 'Carbon Dioxide Removal Assembly', AR, ev('evidence-atmosphere-overview', 'evidence-cdra-operations', 'evidence-cabin-quality'), { criticality: 'critical', sourceClaimIds: ['atm-overview-006', 'atm-cdra-001', 'atm-cdra-002', 'atm-cabin-002', 'atm-cabin-005'] }),
  component('component-desiccant-adsorbent-bed', 'Desiccant Adsorbent Bed', AR, ev('evidence-cdra-operations'), { lifecycleStatus: 'historic', sourceClaimIds: ['atm-cdra-002'] }),
  component('component-air-selector-valves', 'Air Selector Valves', AR, ev('evidence-cdra-operations'), { lifecycleStatus: 'historic', sourceClaimIds: ['atm-cdra-002'] }),
  component('component-trace-contaminant-control-system', 'Trace Contaminant Control System', AR, ev('evidence-atmosphere-overview', 'evidence-cabin-quality'), { sourceClaimIds: ['atm-overview-003', 'atm-cabin-003'] }),
  component('component-molecular-sieve-bed', 'Molecular Sieve Bed', AR, ev('evidence-cabin-quality'), { sourceClaimIds: ['atm-cabin-003'] }),
  component('component-catalytic-oxidizer', 'Catalytic Oxidizer', AR, ev('evidence-cabin-quality'), { sourceClaimIds: ['atm-cabin-003'] }),
  component('component-common-cabin-air-assembly', 'Common Cabin Air Assembly', AR, ev('evidence-air-architecture'), { sourceClaimIds: ['atm-air-003'] }),
  component('component-charcoal-hepa-integrated-particle-scrubber', 'Charcoal HEPA Integrated Particle Scrubber', AR, ev('evidence-air-architecture', 'evidence-human-standard'), { sourceClaimIds: ['atm-air-003', 'atm-std-010'] }),
  component('component-sample-distribution-system', 'Cabin Air Sample Distribution System', AR, ev('evidence-atmosphere-overview'), { sourceClaimIds: ['atm-overview-005'] }),
  component('component-major-constituent-analyzer', 'Major Constituent Analyzer', AR, ev('evidence-atmosphere-overview'), { sourceClaimIds: ['atm-overview-005'] }),
  component('component-air-quality-monitor', 'Air Quality Monitor', AR, ev('evidence-air-architecture', 'evidence-atmosphere-overview'), { sourceClaimIds: ['atm-air-006', 'atm-overview-004'] }),
  component('component-anita-2-inflight-analyzer', 'ANITA-2 In-flight Analyzer', AR, ev('evidence-air-architecture'), { sourceClaimIds: ['atm-air-006'] }),
  component('component-carbon-dioxide-reduction-assembly', 'Carbon Dioxide Reduction Assembly (Sabatier)', AR, ev('evidence-oxygen-recovery'), { criticality: 'high', sourceClaimIds: ['atm-recovery-001', 'atm-recovery-002'] }),
  component('component-sabatier-reactor', 'Sabatier Reactor', AR, ev('evidence-oxygen-recovery'), { criticality: 'high', sourceClaimIds: ['atm-recovery-001', 'atm-recovery-002'] }),
  component('component-four-bed-carbon-dioxide-scrubber', 'Four-Bed Carbon Dioxide Scrubber', AR, ev('evidence-air-architecture'), { lifecycleStatus: 'proposed', sourceClaimIds: ['atm-air-004'] }),
  component('component-thermal-amine-scrubber', 'Thermal-Amine Scrubber', AR, ev('evidence-air-architecture'), { lifecycleStatus: 'proposed', sourceClaimIds: ['atm-air-005'] }),
  component('component-plasma-pyrolysis-assembly', 'Plasma Pyrolysis Assembly (Proposed Research)', AR, ev('evidence-oxygen-recovery'), { lifecycleStatus: 'proposed', criticality: 'low', sourceClaimIds: ['atm-recovery-003'] }),

  // Resources are scoped to atmosphere flows; feed water is an OGA input, not Water Recovery hardware.
  resource('resource-cabin-atmosphere', 'Cabin Atmosphere', 'kPa', 'environmental', ev('evidence-atmosphere-overview', 'evidence-human-standard'), { sourceClaimIds: ['atm-overview-004', 'atm-std-004'] }),
  resource('resource-oxygen', 'Oxygen', 'kPa', 'environmental', ev('evidence-atmosphere-overview', 'evidence-human-standard'), { sourceClaimIds: ['atm-overview-004', 'atm-std-002'] }),
  resource('resource-nitrogen', 'Nitrogen', 'kPa', 'environmental', ev('evidence-atmosphere-overview'), { sourceClaimIds: ['atm-overview-002', 'atm-overview-004'] }),
  resource('resource-carbon-dioxide', 'Carbon Dioxide', 'mmHg', 'environmental', ev('evidence-atmosphere-overview', 'evidence-human-standard', 'evidence-jsc-20584'), { sourceClaimIds: ['atm-overview-004', 'atm-std-003', 'atm-jsc-002'] }),
  resource('resource-hydrogen', 'Hydrogen', 'kPa', 'consumable', ev('evidence-atmosphere-overview', 'evidence-oxygen-recovery'), { sourceClaimIds: ['atm-overview-004', 'atm-recovery-002'] }),
  resource('resource-methane', 'Methane', 'kPa', 'consumable', ev('evidence-atmosphere-overview', 'evidence-oxygen-recovery'), { sourceClaimIds: ['atm-overview-004', 'atm-recovery-002'] }),
  resource('resource-oga-feed-water', 'OGA Feed Water', 'L', 'consumable', ev('evidence-oga-status'), { sourceClaimIds: ['atm-oga-001'] }),
  resource('resource-trace-contaminants', 'Trace Chemical Contaminants', 'ppm', 'environmental', ev('evidence-atmosphere-overview', 'evidence-cabin-quality', 'evidence-jsc-20584'), { sourceClaimIds: ['atm-overview-003', 'atm-cabin-001', 'atm-jsc-003'] }),
  resource('resource-particulate-matter', 'Particulate Matter', 'mg/m3', 'environmental', ev('evidence-cabin-quality', 'evidence-human-standard'), { sourceClaimIds: ['atm-cabin-001', 'atm-std-009'] }),

  // Requirements are source-derived and retain their verification status.
  requirement('requirement-atmosphere-diluent-gas', 'Atmosphere Diluent Gas', 'Cabin atmospheric composition shall contain at least 30% diluent gas, assuming the balance is oxygen.', ev('evidence-human-standard'), { sourceClaimIds: ['atm-std-001'], verificationMethod: 'documented standard review', verificationStatus: 'planned' }),
  requirement('requirement-atmosphere-oxygen-partial-pressure', 'Atmosphere Oxygen Partial Pressure', 'Maintain indefinite normoxia target PIO2 of 145-155 mmHg; monitor excursions.', ev('evidence-human-standard'), { sourceClaimIds: ['atm-std-002'], verificationMethod: 'telemetry and standard review', verificationStatus: 'planned' }),
  requirement('requirement-atmosphere-carbon-dioxide', 'Atmosphere Carbon Dioxide', 'Average one-hour CO2 partial pressure in the habitable volume shall be no more than 3 mmHg.', ev('evidence-human-standard'), { sourceClaimIds: ['atm-std-003'], verificationMethod: 'telemetry and standard review', verificationStatus: 'planned' }),
  requirement('requirement-atmosphere-total-pressure', 'Atmosphere Total Pressure', 'For indefinite human exposure, total pressure shall remain greater than 34.5 kPa and no more than 103 kPa.', ev('evidence-human-standard'), { sourceClaimIds: ['atm-std-004'], verificationMethod: 'telemetry and standard review', verificationStatus: 'planned' }),
  requirement('requirement-atmosphere-pressure-change-rate', 'Atmosphere Pressure Change Rate', 'For pressure changes greater than 1 psi, total internal vehicle pressure change shall not exceed 13.5 psi/min.', ev('evidence-human-standard'), { sourceClaimIds: ['atm-std-005'], verificationMethod: 'telemetry and standard review', verificationStatus: 'planned' }),
  requirement('requirement-atmosphere-gaseous-contamination', 'Gaseous Contamination Limits', 'Trace gaseous contaminants shall be controlled using the applicable JSC-20584 SMAC values.', ev('evidence-human-standard', 'evidence-jsc-20584'), { sourceClaimIds: ['atm-std-008', 'atm-jsc-001', 'atm-jsc-003'], verificationMethod: 'air-quality monitoring', verificationStatus: 'planned' }),
  requirement('requirement-atmosphere-particulate-matter', 'Atmosphere Particulate Limits', 'Total dust shall remain below 3 mg/m3 and respirable fraction below 1 mg/m3.', ev('evidence-human-standard'), { sourceClaimIds: ['atm-std-009'], verificationMethod: 'particulate monitoring', verificationStatus: 'planned' }),
  requirement('requirement-atmosphere-microbial-safety', 'Atmosphere Microbial Safety', 'Habitable-atmosphere air shall be microbiologically safe; HEPA filtration is a documented control.', ev('evidence-human-standard'), { sourceClaimIds: ['atm-std-010'], verificationMethod: 'HEPA performance verification', verificationStatus: 'planned' }),
  requirement('requirement-atmosphere-single-failure-tolerance', 'Critical Atmosphere Single-Failure Tolerance', 'No single failure or operator error may result in loss of redundancy for a life-sustaining function.', ev('evidence-ssp-51721'), { sourceClaimIds: ['atm-ssp-003'], priority: 'critical', verificationMethod: 'hazard analysis and test', verificationStatus: 'planned' }),
  requirement('requirement-atmosphere-two-failure-tolerance', 'Catastrophic Atmosphere Two-Failure Tolerance', 'No combination of two failures or operator errors may create a catastrophic hazard.', ev('evidence-ssp-51721'), { sourceClaimIds: ['atm-ssp-004'], priority: 'critical', verificationMethod: 'hazard analysis and test', verificationStatus: 'planned' }),

  // Ranges are explicitly simulated seed values; source-derived limits remain in requirements.
  telemetry('telemetry-cabin-total-pressure', 'Cabin Total Pressure', 'cabin_total_pressure', 'kPa', 34.5, 103, ev('evidence-simulated-telemetry', 'evidence-human-standard'), { rangeBasis: 'requirement-atmosphere-total-pressure' }),
  telemetry('telemetry-oxygen-partial-pressure', 'Oxygen Partial Pressure', 'oxygen_partial_pressure', 'mmHg', 145, 155, ev('evidence-simulated-telemetry', 'evidence-human-standard'), { rangeBasis: 'requirement-atmosphere-oxygen-partial-pressure' }),
  telemetry('telemetry-carbon-dioxide-partial-pressure', 'Carbon Dioxide Partial Pressure', 'carbon_dioxide_partial_pressure', 'mmHg', 0, 3, ev('evidence-simulated-telemetry', 'evidence-human-standard'), { rangeBasis: 'requirement-atmosphere-carbon-dioxide' }),
  telemetry('telemetry-nitrogen-partial-pressure', 'Nitrogen Partial Pressure', 'nitrogen_partial_pressure', 'kPa', 70, 85, ev('evidence-simulated-telemetry', 'evidence-atmosphere-overview'), { rangeBasis: 'atm-overview-004' }),
  telemetry('telemetry-hydrogen-partial-pressure', 'Hydrogen Partial Pressure', 'hydrogen_partial_pressure', 'kPa', 0, 1, ev('evidence-simulated-telemetry', 'evidence-atmosphere-overview'), { rangeBasis: 'atm-overview-004' }),
  telemetry('telemetry-methane-partial-pressure', 'Methane Partial Pressure', 'methane_partial_pressure', 'kPa', 0, 1, ev('evidence-simulated-telemetry', 'evidence-atmosphere-overview'), { rangeBasis: 'atm-overview-004' }),
  telemetry('telemetry-trace-contaminant-load', 'Trace Contaminant Load', 'trace_contaminant_load', 'ppm', 0, 3, ev('evidence-simulated-telemetry', 'evidence-jsc-20584'), { rangeBasis: 'requirement-atmosphere-gaseous-contamination' }),
  telemetry('telemetry-cdra-differential-pressure', 'CDRA Differential Pressure', 'cdra_differential_pressure', 'kPa', 0, 10, ev('evidence-simulated-telemetry', 'evidence-atmosphere-overview'), { rangeBasis: 'atm-overview-006' }),
  telemetry('telemetry-oga-oxygen-production', 'OGA Oxygen Production', 'oga_oxygen_production', 'kg/day', 0, 1, ev('evidence-simulated-telemetry', 'evidence-oga-status'), { rangeBasis: 'atm-oga-001' }),
  telemetry('telemetry-cabin-humidity', 'Cabin Humidity', 'cabin_humidity', '%', 20, 60, ev('evidence-simulated-telemetry', 'evidence-human-standard'), { rangeBasis: 'atm-std-006', assumptions: ['Thermal and humidity control hardware is out of scope; this channel is an atmosphere compatibility marker only.'] }),
  telemetry('telemetry-cabin-temperature', 'Cabin Temperature', 'cabin_temperature', 'degC', 18, 28, ev('evidence-simulated-telemetry', 'evidence-human-standard'), { rangeBasis: 'atm-std-006', assumptions: ['Thermal and humidity control hardware is out of scope; this channel is an atmosphere compatibility marker only.'] }),
  telemetry('telemetry-particulate-load', 'Particulate Load', 'particulate_load', 'mg/m3', 0, 3, ev('evidence-simulated-telemetry', 'evidence-human-standard'), { rangeBasis: 'requirement-atmosphere-particulate-matter' }),
  telemetry('telemetry-smoke-detection-status', 'Smoke Detection Status', 'smoke_detection_status', 'state', 0, 1, ev('evidence-simulated-telemetry', 'evidence-ssp-51721'), { rangeBasis: 'atm-ssp-001' }),
  telemetry('telemetry-pressure-change-rate', 'Cabin Pressure Change Rate', 'cabin_pressure_change_rate', 'psi/min', 0, 13.5, ev('evidence-simulated-telemetry', 'evidence-human-standard'), { rangeBasis: 'requirement-atmosphere-pressure-change-rate' }),
  telemetry('telemetry-air-quality-monitor-status', 'Air Quality Monitor Status', 'air_quality_monitor_status', 'state', 0, 1, ev('evidence-simulated-telemetry', 'evidence-air-architecture'), { rangeBasis: 'atm-air-006' }),

  failure('failure-acs-overpressure', 'ACS Overpressure Event', 'pressure-control or relief path unavailable', ['cabin total pressure may exceed the approved range'], ev('evidence-ssp-51721', 'evidence-atmosphere-overview'), { severity: 'critical', mitigationReferences: ['requirement-atmosphere-total-pressure', 'requirement-atmosphere-single-failure-tolerance'], sourceClaimIds: ['atm-overview-002', 'atm-ssp-003'] }),
  failure('failure-acs-rapid-depressurization', 'Rapid Depressurization Detection Failure', 'depressurization detector fails to identify a pressure-rate excursion', ['crew response may be delayed', 'loss of habitable atmosphere may go undetected'], ev('evidence-ssp-51721', 'evidence-atmosphere-overview'), { severity: 'critical', mitigationReferences: ['requirement-atmosphere-pressure-change-rate'], sourceClaimIds: ['atm-overview-002', 'atm-ssp-001'] }),
  failure('failure-cdra-differential-pressure', 'CDRA Increased Differential Pressure', 'adsorbent bed requires cleaning or flow path performance degrades', ['carbon dioxide removal capacity may be reduced'], ev('evidence-atmosphere-overview', 'evidence-cdra-operations'), { mitigationReferences: ['requirement-atmosphere-carbon-dioxide'], sourceClaimIds: ['atm-overview-006', 'atm-cdra-002'] }),
  failure('failure-oga-shutdown', 'Oxygen Generation Assembly Shutdown', 'electrolysis stack or process controller fault', ['oxygen production unavailable', 'oxygen recovery path loses feed'], ev('evidence-oga-status', 'evidence-oxygen-recovery'), { severity: 'critical', mitigationReferences: ['requirement-atmosphere-oxygen-partial-pressure'], sourceClaimIds: ['atm-oga-001', 'atm-recovery-002'] }),
  failure('failure-trace-contaminant-control', 'Trace Contaminant Control Degradation', 'adsorbent or catalytic media capacity is reduced', ['trace contaminant concentration can rise above applicable limits'], ev('evidence-cabin-quality', 'evidence-jsc-20584'), { mitigationReferences: ['requirement-atmosphere-gaseous-contamination'], sourceClaimIds: ['atm-overview-003', 'atm-cabin-003'] }),
];

type EdgeOptions = { evidence?: EvidenceRecord[]; rationale?: string; assumptions?: string[]; direction?: 'directed' | 'undirected' };
function edge(id: string, source: string, target: string, relationship: GraphEdge['relationship'], options: EdgeOptions = {}): GraphEdge {
  const direction = options.direction ?? 'directed';
  const assumptions = options.assumptions ?? [];
  return GraphEdgeSchema.parse({ id, source, target, relationship, label: relationship.replace(/_/g, ' '), evidence: options.evidence ?? ev('evidence-project-assumption'), rationale: options.rationale, assumptions, direction, properties: { direction, assumptions, ...(options.rationale ? { rationale: options.rationale } : {}) } });
}

const architectureEvidence = ev('evidence-atmosphere-overview', 'evidence-air-architecture');
const assumption = { rationale: 'Part-level topology is a bounded project model; source claim IDs identify the supported function.', assumptions: ['Illustrative topology; not a certified ISS configuration.'] };

export const eclssEdges: GraphEdge[] = [
  edge('edge-system-acs', 'system-atmosphere', ACS, 'CONTAINS', { evidence: ev('evidence-atmosphere-overview'), rationale: 'Approved claim atm-overview-001/002 establishes ACS as an in-scope major subsystem.' }),
  edge('edge-system-ar', 'system-atmosphere', AR, 'CONTAINS', { evidence: ev('evidence-atmosphere-overview'), rationale: 'Approved claim atm-overview-001/003 establishes AR as an in-scope major subsystem.' }),
  ...[
    ['component-cabin-pressure-control-assembly', ACS], ['component-overpressure-relief-valve', ACS], ['component-pressure-equalization-interface', ACS], ['component-rapid-depressurization-detector', ACS], ['component-nitrogen-supply-manifold', ACS], ['component-oxygen-supply-manifold', ACS], ['component-nitrogen-high-pressure-tank', ACS], ['component-oxygen-high-pressure-tank', ACS], ['component-nors-resupply-interface', ACS], ['component-oxygen-generation-assembly', ACS], ['component-oxygen-outlet', ACS], ['component-hydrogen-outlet', ACS],
    ['component-carbon-dioxide-removal-assembly', AR], ['component-desiccant-adsorbent-bed', AR], ['component-air-selector-valves', AR], ['component-trace-contaminant-control-system', AR], ['component-molecular-sieve-bed', AR], ['component-catalytic-oxidizer', AR], ['component-common-cabin-air-assembly', AR], ['component-charcoal-hepa-integrated-particle-scrubber', AR], ['component-sample-distribution-system', AR], ['component-major-constituent-analyzer', AR], ['component-air-quality-monitor', AR], ['component-anita-2-inflight-analyzer', AR], ['component-carbon-dioxide-reduction-assembly', AR], ['component-sabatier-reactor', AR], ['component-four-bed-carbon-dioxide-scrubber', AR], ['component-thermal-amine-scrubber', AR], ['component-plasma-pyrolysis-assembly', AR],
  ].map(([id, subsystem]) => edge(`edge-${subsystem}-${id}`, subsystem, id, 'CONTAINS', { evidence: architectureEvidence, ...assumption })),

  edge('edge-nitrogen-tank-resupply', 'component-nors-resupply-interface', 'component-nitrogen-high-pressure-tank', 'CONNECTS_TO', { evidence: ev('evidence-atmosphere-overview'), rationale: 'Approved claim atm-overview-002 describes NORS tank recharge.' }),
  edge('edge-oxygen-tank-resupply', 'component-nors-resupply-interface', 'component-oxygen-high-pressure-tank', 'CONNECTS_TO', { evidence: ev('evidence-atmosphere-overview'), rationale: 'Approved claim atm-overview-002 describes NORS tank recharge.' }),
  edge('edge-nitrogen-tank-manifold', 'component-nitrogen-high-pressure-tank', 'component-nitrogen-supply-manifold', 'SUPPLIES', { evidence: ev('evidence-atmosphere-overview'), ...assumption }),
  edge('edge-oxygen-tank-manifold', 'component-oxygen-high-pressure-tank', 'component-oxygen-supply-manifold', 'SUPPLIES', { evidence: ev('evidence-atmosphere-overview'), ...assumption }),
  edge('edge-nitrogen-manifold-resource', 'component-nitrogen-supply-manifold', 'resource-nitrogen', 'SUPPLIES', { evidence: ev('evidence-atmosphere-overview') }),
  edge('edge-oxygen-manifold-resource', 'component-oxygen-supply-manifold', 'resource-oxygen', 'SUPPLIES', { evidence: ev('evidence-atmosphere-overview') }),
  edge('edge-pressure-cabin-resource', 'component-cabin-pressure-control-assembly', 'resource-cabin-atmosphere', 'SUPPLIES', { evidence: ev('evidence-atmosphere-overview') }),
  edge('edge-oga-feed-water', 'resource-oga-feed-water', 'component-oxygen-generation-assembly', 'SUPPLIES', { evidence: ev('evidence-oga-status'), rationale: 'Approved claim atm-oga-001 identifies feed water as an OGA input.' }),
  edge('edge-oga-oxygen-outlet', 'component-oxygen-generation-assembly', 'component-oxygen-outlet', 'CONNECTS_TO', { evidence: ev('evidence-oga-status') }),
  edge('edge-oga-hydrogen-outlet', 'component-oxygen-generation-assembly', 'component-hydrogen-outlet', 'CONNECTS_TO', { evidence: ev('evidence-oga-status') }),
  edge('edge-oxygen-outlet-resource', 'component-oxygen-outlet', 'resource-oxygen', 'SUPPLIES', { evidence: ev('evidence-oga-status') }),
  edge('edge-hydrogen-outlet-resource', 'component-hydrogen-outlet', 'resource-hydrogen', 'SUPPLIES', { evidence: ev('evidence-oga-status', 'evidence-oxygen-recovery') }),
  edge('edge-cdra-resource', 'component-carbon-dioxide-removal-assembly', 'resource-carbon-dioxide', 'SUPPLIES', { evidence: ev('evidence-atmosphere-overview', 'evidence-cdra-operations') }),
  edge('edge-cdra-desiccant', 'component-carbon-dioxide-removal-assembly', 'component-desiccant-adsorbent-bed', 'CONNECTS_TO', { evidence: ev('evidence-cdra-operations') }),
  edge('edge-cdra-valves', 'component-carbon-dioxide-removal-assembly', 'component-air-selector-valves', 'CONNECTS_TO', { evidence: ev('evidence-cdra-operations') }),
  edge('edge-trace-media', 'component-trace-contaminant-control-system', 'component-molecular-sieve-bed', 'CONNECTS_TO', { evidence: ev('evidence-cabin-quality'), ...assumption }),
  edge('edge-trace-catalyst', 'component-trace-contaminant-control-system', 'component-catalytic-oxidizer', 'CONNECTS_TO', { evidence: ev('evidence-cabin-quality'), ...assumption }),
  edge('edge-cabin-air-scrubber', 'component-common-cabin-air-assembly', 'component-charcoal-hepa-integrated-particle-scrubber', 'CONNECTS_TO', { evidence: ev('evidence-air-architecture') }),
  edge('edge-cabin-air-cdra', 'component-common-cabin-air-assembly', 'component-carbon-dioxide-removal-assembly', 'SUPPLIES', { evidence: ev('evidence-air-architecture'), ...assumption }),
  edge('edge-cabin-air-trace', 'component-common-cabin-air-assembly', 'component-trace-contaminant-control-system', 'SUPPLIES', { evidence: ev('evidence-atmosphere-overview'), ...assumption }),
  edge('edge-sample-distribution-analyzer', 'component-sample-distribution-system', 'component-major-constituent-analyzer', 'CONNECTS_TO', { evidence: ev('evidence-atmosphere-overview') }),
  edge('edge-air-quality-anita', 'component-air-quality-monitor', 'component-anita-2-inflight-analyzer', 'CONNECTS_TO', { evidence: ev('evidence-air-architecture') }),
  edge('edge-cabin-sample-distribution', 'component-common-cabin-air-assembly', 'component-sample-distribution-system', 'SUPPLIES', { evidence: ev('evidence-atmosphere-overview'), ...assumption }),
  edge('edge-cdra-sabatier', 'component-carbon-dioxide-removal-assembly', 'component-carbon-dioxide-reduction-assembly', 'DEPENDS_ON', { evidence: ev('evidence-oxygen-recovery'), rationale: 'Approved claims atm-recovery-001/002 connect CO2 processing and oxygen recovery.' }),
  edge('edge-sabatier-reactor', 'component-carbon-dioxide-reduction-assembly', 'component-sabatier-reactor', 'CONTAINS', { evidence: ev('evidence-oxygen-recovery') }),
  edge('edge-sabatier-co2', 'component-sabatier-reactor', 'resource-carbon-dioxide', 'SUPPLIES', { evidence: ev('evidence-oxygen-recovery') }),
  edge('edge-sabatier-hydrogen', 'component-sabatier-reactor', 'resource-hydrogen', 'DEPENDS_ON', { evidence: ev('evidence-oxygen-recovery') }),
  edge('edge-sabatier-methane', 'component-sabatier-reactor', 'resource-methane', 'SUPPLIES', { evidence: ev('evidence-oxygen-recovery') }),
  edge('edge-plasma-research', 'component-plasma-pyrolysis-assembly', 'component-sabatier-reactor', 'DEPENDS_ON', { evidence: ev('evidence-oxygen-recovery'), rationale: 'Proposed research path only; not current ISS hardware.', assumptions: ['Proposed technology, excluded from current capability claims.'] }),
  edge('edge-four-bed-cdra', 'component-four-bed-carbon-dioxide-scrubber', 'component-carbon-dioxide-removal-assembly', 'DEPENDS_ON', { evidence: ev('evidence-air-architecture'), rationale: 'Technology demonstration context, not a current hardware assertion.' }),
  edge('edge-amine-cdra', 'component-thermal-amine-scrubber', 'component-carbon-dioxide-removal-assembly', 'DEPENDS_ON', { evidence: ev('evidence-air-architecture'), rationale: 'Technology demonstration context, not a current hardware assertion.' }),

  ...[
    ['component-cabin-pressure-control-assembly', 'requirement-atmosphere-total-pressure'], ['component-overpressure-relief-valve', 'requirement-atmosphere-total-pressure'], ['component-pressure-equalization-interface', 'requirement-atmosphere-pressure-change-rate'], ['component-rapid-depressurization-detector', 'requirement-atmosphere-pressure-change-rate'], ['component-nitrogen-supply-manifold', 'requirement-atmosphere-diluent-gas'], ['component-oxygen-supply-manifold', 'requirement-atmosphere-oxygen-partial-pressure'], ['component-oxygen-generation-assembly', 'requirement-atmosphere-oxygen-partial-pressure'], ['component-carbon-dioxide-removal-assembly', 'requirement-atmosphere-carbon-dioxide'], ['component-trace-contaminant-control-system', 'requirement-atmosphere-gaseous-contamination'], ['component-charcoal-hepa-integrated-particle-scrubber', 'requirement-atmosphere-microbial-safety'], ['component-charcoal-hepa-integrated-particle-scrubber', 'requirement-atmosphere-particulate-matter'], ['component-air-quality-monitor', 'requirement-atmosphere-gaseous-contamination'], ['component-cabin-pressure-control-assembly', 'requirement-atmosphere-single-failure-tolerance'], ['component-carbon-dioxide-removal-assembly', 'requirement-atmosphere-single-failure-tolerance'], ['component-oxygen-generation-assembly', 'requirement-atmosphere-two-failure-tolerance'],
  ].map(([source, target], index) => edge(`edge-requirement-${index + 1}`, source, target, 'HAS_REQUIREMENT', { evidence: source.includes('carbon-dioxide') ? ev('evidence-atmosphere-overview', 'evidence-human-standard') : ev('evidence-human-standard'), ...assumption })),

  ...[
    ['telemetry-cabin-total-pressure', 'resource-cabin-atmosphere'], ['telemetry-oxygen-partial-pressure', 'resource-oxygen'], ['telemetry-carbon-dioxide-partial-pressure', 'resource-carbon-dioxide'], ['telemetry-nitrogen-partial-pressure', 'resource-nitrogen'], ['telemetry-hydrogen-partial-pressure', 'resource-hydrogen'], ['telemetry-methane-partial-pressure', 'resource-methane'], ['telemetry-trace-contaminant-load', 'resource-trace-contaminants'], ['telemetry-cdra-differential-pressure', 'component-carbon-dioxide-removal-assembly'], ['telemetry-oga-oxygen-production', 'component-oxygen-generation-assembly'], ['telemetry-cabin-humidity', 'resource-cabin-atmosphere'], ['telemetry-cabin-temperature', 'resource-cabin-atmosphere'], ['telemetry-particulate-load', 'resource-particulate-matter'], ['telemetry-smoke-detection-status', 'resource-cabin-atmosphere'], ['telemetry-pressure-change-rate', 'resource-cabin-atmosphere'], ['telemetry-air-quality-monitor-status', 'component-air-quality-monitor'],
  ].map(([source, target], index) => edge(`edge-telemetry-${index + 1}`, source, target, 'MONITORS', { evidence: ev('evidence-simulated-telemetry'), rationale: 'Telemetry channel is a simulation-ready marker; no live value is claimed.' })),

  ...[
    ['component-cabin-pressure-control-assembly', 'telemetry-cabin-total-pressure'], ['component-oxygen-generation-assembly', 'telemetry-oga-oxygen-production'], ['component-carbon-dioxide-removal-assembly', 'telemetry-cdra-differential-pressure'], ['component-air-quality-monitor', 'telemetry-trace-contaminant-load'], ['resource-oxygen', 'telemetry-oxygen-partial-pressure'], ['resource-carbon-dioxide', 'telemetry-carbon-dioxide-partial-pressure'],
  ].map(([source, target], index) => edge(`edge-has-telemetry-${index + 1}`, source, target, 'HAS_TELEMETRY', { evidence: ev('evidence-simulated-telemetry') })),

  ...[
    ['component-cabin-pressure-control-assembly', 'failure-acs-overpressure'], ['component-rapid-depressurization-detector', 'failure-acs-rapid-depressurization'], ['component-carbon-dioxide-removal-assembly', 'failure-cdra-differential-pressure'], ['component-oxygen-generation-assembly', 'failure-oga-shutdown'], ['component-trace-contaminant-control-system', 'failure-trace-contaminant-control'],
  ].map(([source, target], index) => edge(`edge-failure-${index + 1}`, source, target, 'HAS_FAILURE_MODE', { evidence: ev('evidence-ssp-51721', 'evidence-atmosphere-overview') })),
];

export const eclssSeedGraph: GraphSnapshot = GraphSnapshotSchema.parse({ nodes: eclssNodes, edges: eclssEdges });

/** All project-owner-approved claims were reviewed for mapping. Claims that
 * would introduce out-of-scope Water Recovery or unsupported topology remain
 * in the registry but are not promoted to standalone graph entities. */
export const approvedClaimIds = [
  'atm-overview-001', 'atm-overview-002', 'atm-overview-003', 'atm-overview-004', 'atm-overview-005', 'atm-overview-006',
  'atm-ssp-001', 'atm-ssp-002', 'atm-ssp-003', 'atm-ssp-004', 'atm-ssp-005',
  'atm-air-001', 'atm-air-002', 'atm-air-003', 'atm-air-004', 'atm-air-005', 'atm-air-006',
  'atm-cabin-001', 'atm-cabin-002', 'atm-cabin-003', 'atm-cabin-004', 'atm-cabin-005', 'atm-cabin-006',
  'atm-cdra-001', 'atm-cdra-002', 'atm-oga-001', 'atm-oga-002', 'atm-oga-003', 'atm-oga-004',
  'atm-recovery-001', 'atm-recovery-002', 'atm-recovery-003',
  'atm-std-001', 'atm-std-002', 'atm-std-003', 'atm-std-004', 'atm-std-005', 'atm-std-006', 'atm-std-007', 'atm-std-008', 'atm-std-009', 'atm-std-010',
  'atm-jsc-001', 'atm-jsc-002', 'atm-jsc-003',
] as const;
const approvedClaimSet = new Set<string>(approvedClaimIds);

export type DataQualityReport = { valid: boolean; errors: string[]; counts: { nodes: number; edges: number; components: number; resources: number; requirements: number; telemetry: number; failures: number } };

/** Deterministic pre-seed checks. Keep diagnostics specific so bad source mappings are actionable. */
export function validateEclssGraph(graph: GraphSnapshot = eclssSeedGraph): DataQualityReport {
  const errors: string[] = [];
  const nodeIds = new Set<string>();
  const edgeIds = new Set<string>();
  const nodeById = new Map(graph.nodes.map((item) => [item.id, item]));
  for (const item of graph.nodes) {
    if (!DomainId.safeParse(item.id).success) errors.push(`node ${item.id} is not a kebab-case domain ID`);
    if (nodeIds.has(item.id)) errors.push(`duplicate node ID: ${item.id}`);
    nodeIds.add(item.id);
    if (item.evidence.length === 0) errors.push(`node ${item.id} has no evidence`);
    for (const record of item.evidence) if (!byEvidenceId.has(record.id)) errors.push(`node ${item.id} references unknown evidence ${record.id}`);
    const sourceClaimIds = item.properties.sourceClaimIds;
    if (sourceClaimIds !== undefined && (!Array.isArray(sourceClaimIds) || sourceClaimIds.some((claimId) => !approvedClaimSet.has(String(claimId))))) errors.push(`node ${item.id} references an unapproved claim ID`);
    if (item.entityType === 'Subsystem') {
      if (typeof item.properties.systemId !== 'string') errors.push(`subsystem ${item.id} has no systemId`);
      else if (!nodeById.has(item.properties.systemId) || nodeById.get(item.properties.systemId)?.entityType !== 'System') errors.push(`subsystem ${item.id} has an unknown system owner`);
    }
    if (item.entityType === 'Component') {
      if (typeof item.properties.subsystemId !== 'string') errors.push(`component ${item.id} has no subsystemId`);
      else if (!nodeById.has(item.properties.subsystemId) || nodeById.get(item.properties.subsystemId)?.entityType !== 'Subsystem') errors.push(`component ${item.id} has an unknown subsystem owner`);
    }
    if (item.entityType === 'Resource') {
      if (typeof item.properties.subsystemId !== 'string') errors.push(`resource ${item.id} has no subsystemId`);
      else if (!nodeById.has(item.properties.subsystemId) || nodeById.get(item.properties.subsystemId)?.entityType !== 'Subsystem') errors.push(`resource ${item.id} has an unknown subsystem owner`);
    }
    if (item.entityType === 'TelemetryChannel') {
      const range = item.properties.nominalRange as { min?: unknown; max?: unknown } | undefined;
      if (!range || typeof range.min !== 'number' || typeof range.max !== 'number' || range.min > range.max) errors.push(`telemetry ${item.id} has an invalid nominal range`);
      if (item.properties.isSimulated !== true) errors.push(`telemetry ${item.id} must be explicitly marked simulated in Phase 1`);
    }
    if (item.entityType === 'FailureScenario') {
      const mitigationReferences = item.properties.mitigationReferences;
      if (!Array.isArray(mitigationReferences) || mitigationReferences.some((id) => !nodeById.has(String(id)))) errors.push(`failure ${item.id} has an unknown mitigation reference`);
    }
    if (/water recovery|water processor|urine processor/i.test(`${item.name} ${item.id}`)) errors.push(`out-of-scope Water Recovery entity: ${item.id}`);
  }
  for (const item of graph.edges) {
    if (!DomainId.safeParse(item.id).success) errors.push(`edge ${item.id} is not a kebab-case domain ID`);
    if (edgeIds.has(item.id)) errors.push(`duplicate edge ID: ${item.id}`);
    edgeIds.add(item.id);
    if (!nodeById.has(item.source) || !nodeById.has(item.target)) errors.push(`edge ${item.id} has an unknown endpoint`);
    if (item.evidence.length === 0) errors.push(`edge ${item.id} has no evidence`);
    for (const record of item.evidence) if (!byEvidenceId.has(record.id)) errors.push(`edge ${item.id} references unknown evidence ${record.id}`);
    if (!RelationshipType.safeParse(item.relationship).success) errors.push(`edge ${item.id} uses an unsupported relationship`);
  }
  const counts = {
    nodes: graph.nodes.length,
    edges: graph.edges.length,
    components: graph.nodes.filter((item) => item.entityType === 'Component').length,
    resources: graph.nodes.filter((item) => item.entityType === 'Resource').length,
    requirements: graph.nodes.filter((item) => item.entityType === 'Requirement').length,
    telemetry: graph.nodes.filter((item) => item.entityType === 'TelemetryChannel').length,
    failures: graph.nodes.filter((item) => item.entityType === 'FailureScenario').length,
  };
  if (counts.nodes < 25) errors.push(`catalog has ${counts.nodes} nodes; at least 25 are required`);
  if (counts.edges < 60) errors.push(`catalog has ${counts.edges} edges; at least 60 are required`);
  if (counts.components + counts.resources < 25 || counts.components + counts.resources > 50) errors.push(`component/resource inventory must remain between 25 and 50 (got ${counts.components + counts.resources})`);
  if (counts.requirements < 10 || counts.requirements > 20) errors.push(`requirements must remain between 10 and 20 (got ${counts.requirements})`);
  if (counts.telemetry < 15 || counts.telemetry > 30) errors.push(`telemetry channels must remain between 15 and 30 (got ${counts.telemetry})`);
  if (counts.failures < 5 || counts.failures > 10) errors.push(`failure scenarios must remain between 5 and 10 (got ${counts.failures})`);
  return { valid: errors.length === 0, errors, counts };
}

const quality = validateEclssGraph(eclssSeedGraph);
if (!quality.valid) throw new Error(`Invalid Atmosphere System seed graph:\n${quality.errors.join('\n')}`);

/** Cypher is fixed application code; values are always supplied as parameters. */
export const seedStatements = [
  'CREATE CONSTRAINT entity_id IF NOT EXISTS FOR (n:Entity) REQUIRE n.id IS UNIQUE',
  'UNWIND $nodes AS item MERGE (n:Entity {id: item.id}) SET n += item.properties, n.name = item.name, n.entityType = item.entityType, n.evidence = item.evidence',
  'UNWIND $edges AS item MATCH (source:Entity {id: item.source}), (target:Entity {id: item.target}) MERGE (source)-[r:RELATES_TO {id: item.id}]->(target) SET r.source = item.source, r.target = item.target, r.relationship = item.relationship, r.label = item.label, r.evidence = item.evidence, r.direction = item.direction, r.rationale = item.rationale, r.assumptions = item.assumptions',
];

export const resetStatements = ['MATCH (n:Entity) DETACH DELETE n'];

export const verificationStatements = {
  nodeCounts: 'MATCH (n:Entity) RETURN count(n) AS nodes, count(CASE WHEN n.evidence IS NOT NULL THEN 1 END) AS evidencedNodes',
  edgeCounts: 'MATCH ()-[r:RELATES_TO]->() RETURN count(r) AS edges, count(CASE WHEN r.evidence IS NOT NULL THEN 1 END) AS evidencedEdges',
} as const;
