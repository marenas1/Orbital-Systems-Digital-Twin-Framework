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
  evidence('evidence-eps-assembly-elements', 'NASA ISS Assembly Elements', 'document', 'high', 'NASA', 'https://www.nasa.gov/international-space-station/international-space-station-assembly-elements/', 'International Space Station Assembly Elements, current assembly-elements listing and solar-array/truss entries', 'Reviewed EPS claim eps-current-004.'),
  evidence('evidence-eps-new-solar-arrays', 'New Solar Arrays to Power NASA\'s International Space Station Research', 'document', 'high', 'NASA', 'https://www.nasa.gov/missions/station/new-solar-arrays-to-power-nasas-international-space-station-research/', 'New Solar Arrays to Power NASA\'s International Space Station Research, body passages on eight legacy arrays, six iROSAs, and augmentation', 'Reviewed EPS claims eps-current-001 through eps-current-003.'),
  evidence('evidence-eps-rosa-impact', 'Roll-Out Solar Arrays Impact Story', 'document', 'high', 'NASA Science, Technology, Mission Directorate', 'https://www.nasa.gov/directorates/stmd/impact-story-roll-out-solar-arrays/', 'Impact Story: Roll-Out Solar Arrays, story body and image caption on ROSA technology, P-6 context, installation, and augmentation', 'Reviewed EPS claim eps-current-005.'),
  evidence('evidence-eps-reference-guide', 'NASA ISS Reference Guide EPS Section', 'document', 'high', 'NASA', 'https://www.nasa.gov/wp-content/uploads/2022/06/508318main_iss_ref_guide_nov2010.pdf?emrc=48126c', 'Electrical Power System (EPS) overview subsection; power-management and distribution equipment descriptions; historical battery and Solar Array Wing descriptions', 'Reviewed EPS claims eps-historical-001 through eps-historical-003.'),
  evidence('evidence-eps-li-ion', 'NASA ISS Lithium-Ion Battery Status', 'document', 'high', 'NASA Technical Reports Server', 'https://ntrs.nasa.gov/citations/20200000004', 'Abstract and battery replacement/status discussion, NASA Technical Reports Server citation 20200000004', 'Reviewed EPS claim eps-historical-004.'),
  evidence('evidence-eps-model-validation', 'NASA EPS Performance-Model Validation', 'document', 'high', 'NASA Technical Reports Server', 'https://ntrs.nasa.gov/citations/20020070612', 'Abstract and model/topology sections, NASA Technical Reports Server citation 20020070612', 'Reviewed EPS claim eps-historical-005.'),
  evidence('evidence-eps-elements-secondary', 'ISS International Space Station Elements Guide', 'document', 'medium', 'National Space Society', 'https://nss.org/wp-content/uploads/2017/07/ISS-International-Space-Station-03-Elements.pdf', 'Electrical power and station-elements sections; secondary module/rack terminology cross-check', 'Reviewed EPS claim eps-historical-006; secondary context only.'),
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
  'UNWIND $edges AS item MATCH (source:Entity {id: item.source}), (target:Entity {id: item.target}) MERGE (source)-[r:RELATES_TO {id: item.id}]->(target) SET r += item.properties, r.source = item.source, r.target = item.target, r.relationship = item.relationship, r.label = item.label, r.evidence = item.evidence, r.direction = item.direction, r.rationale = item.rationale, r.assumptions = item.assumptions',
];

export const resetStatements = ['MATCH (n:Entity) DETACH DELETE n'];

export const verificationStatements = {
  nodeCounts: 'MATCH (n:Entity) RETURN count(n) AS nodes, count(CASE WHEN n.evidence IS NOT NULL THEN 1 END) AS evidencedNodes',
  edgeCounts: 'MATCH ()-[r:RELATES_TO]->() RETURN count(r) AS edges, count(CASE WHEN r.evidence IS NOT NULL THEN 1 END) AS evidencedEdges',
} as const;

/* -------------------------------------------------------------------------- */
/* Electrical Power System (EPS) Phase 1 fixture                             */
/* -------------------------------------------------------------------------- */

/** Stable EPS identifiers.  The EPS-specific names are deliberate: they make
 * an accidental collision with the completed Atmosphere slice immediately
 * visible in review and in the deterministic validator. */
export const epsSystemIds = {
  system: 'system-electrical-power',
  generation: 'subsystem-eps-generation',
  storage: 'subsystem-eps-storage',
  pmad: 'subsystem-eps-pmad',
} as const;
export const EPS_SYSTEM_ID = epsSystemIds.system;
export const EPS_SUBSYSTEM_IDS = {
  generation: epsSystemIds.generation,
  storage: epsSystemIds.storage,
  pmad: epsSystemIds.pmad,
} as const;

export const epsTruthClasses = ['documented', 'inferred', 'simulated', 'illustrative'] as const;
export type EpsTruthClass = (typeof epsTruthClasses)[number];
export const epsApplicabilityStatuses = ['current', 'historical', 'configuration-limited'] as const;
export type EpsApplicability = (typeof epsApplicabilityStatuses)[number];

/** Candidate claims promoted by the Phase 1 review.  Their IDs intentionally
 * match references/electrical/claims.json so an evidence panel can resolve a
 * graph fact back to the source manifest without an adapter. */
export const approvedEpsClaimIds = [
  'eps-current-001', 'eps-current-002', 'eps-current-003', 'eps-current-004', 'eps-current-005',
  'eps-historical-001', 'eps-historical-002', 'eps-historical-003', 'eps-historical-004', 'eps-historical-005', 'eps-historical-006',
] as const;
const approvedEpsClaimSet = new Set<string>(approvedEpsClaimIds);

export const epsClaimRegistry = [
  { id: 'eps-current-001', evidenceId: 'evidence-eps-assembly-elements', truthClass: 'documented' as const, applicability: 'current' as const },
  { id: 'eps-current-002', evidenceId: 'evidence-eps-rosa-impact', truthClass: 'documented' as const, applicability: 'current' as const },
  { id: 'eps-current-003', evidenceId: 'evidence-eps-rosa-impact', truthClass: 'documented' as const, applicability: 'current' as const },
  { id: 'eps-current-004', evidenceId: 'evidence-eps-assembly-elements', truthClass: 'documented' as const, applicability: 'current' as const },
  { id: 'eps-current-005', evidenceId: 'evidence-eps-rosa-impact', truthClass: 'documented' as const, applicability: 'current' as const },
  { id: 'eps-historical-001', evidenceId: 'evidence-eps-reference-guide', truthClass: 'documented' as const, applicability: 'historical' as const },
  { id: 'eps-historical-002', evidenceId: 'evidence-eps-reference-guide', truthClass: 'documented' as const, applicability: 'historical' as const },
  { id: 'eps-historical-003', evidenceId: 'evidence-eps-reference-guide', truthClass: 'documented' as const, applicability: 'historical' as const },
  { id: 'eps-historical-004', evidenceId: 'evidence-eps-li-ion', truthClass: 'documented' as const, applicability: 'historical' as const },
  { id: 'eps-historical-005', evidenceId: 'evidence-eps-model-validation', truthClass: 'documented' as const, applicability: 'historical' as const },
  { id: 'eps-historical-006', evidenceId: 'evidence-eps-elements-secondary', truthClass: 'documented' as const, applicability: 'historical' as const },
] as const;

const epsEvidence = (...ids: string[]): EvidenceRecord[] => ev(...ids);
const epsMetadata = (
  truthClass: EpsTruthClass,
  applicability: EpsApplicability,
  sourceClaimIds: readonly string[],
  extra: Record<string, unknown> = {},
): Record<string, unknown> => ({
  truthClass,
  applicability,
  reviewStatus: 'reviewed',
  sourceClaimIds: [...sourceClaimIds],
  ...extra,
});

function epsNode(
  id: string,
  label: GraphNode['label'],
  name: string,
  entityType: GraphNode['entityType'],
  evidence: EvidenceRecord[],
  truthClass: EpsTruthClass,
  applicability: EpsApplicability,
  sourceClaimIds: readonly string[],
  properties: Record<string, unknown> = {},
): GraphNode {
  return GraphNodeSchema.parse({
    id,
    label,
    name,
    entityType,
    evidence,
    truthClass,
    applicability,
    properties: epsMetadata(truthClass, applicability, sourceClaimIds, properties),
  });
}

function epsComponent(
  id: string,
  name: string,
  subsystemId: string,
  evidence: EvidenceRecord[],
  truthClass: EpsTruthClass,
  applicability: EpsApplicability,
  sourceClaimIds: readonly string[],
  properties: Record<string, unknown> = {},
): GraphNode {
  return epsNode(id, 'Component', name, 'Component', evidence, truthClass, applicability, sourceClaimIds, {
    subsystemId,
    criticality: 'high',
    lifecycleStatus: applicability === 'historical' ? 'historic' : 'current',
    ...properties,
  });
}

function epsResource(
  id: string,
  name: string,
  unit: string,
  evidence: EvidenceRecord[],
  truthClass: EpsTruthClass,
  applicability: EpsApplicability,
  sourceClaimIds: readonly string[],
  properties: Record<string, unknown> = {},
): GraphNode {
  return epsNode(id, 'Resource', name, 'Resource', evidence, truthClass, applicability, sourceClaimIds, {
    subsystemId: epsSystemIds.pmad,
    unit,
    resourceType: 'capacity',
    ...properties,
  });
}

function epsRequirement(
  id: string,
  name: string,
  statement: string,
  evidence: EvidenceRecord[],
  truthClass: EpsTruthClass,
  applicability: EpsApplicability,
  sourceClaimIds: readonly string[],
  properties: Record<string, unknown> = {},
): GraphNode {
  return epsNode(id, 'Requirement', name, 'Requirement', evidence, truthClass, applicability, sourceClaimIds, {
    priority: 'high',
    status: 'active',
    verificationStatus: 'planned',
    statement,
    ...properties,
  });
}

function epsTelemetry(
  id: string,
  name: string,
  metric: string,
  unit: string,
  min: number,
  max: number,
  evidence: EvidenceRecord[],
  sourceClaimIds: readonly string[],
  rangeBasis: string,
): GraphNode {
  return epsNode(id, 'TelemetryChannel', name, 'TelemetryChannel', evidence, 'simulated', 'configuration-limited', sourceClaimIds, {
    metric,
    unit,
    nominalRange: { min, max },
    cadenceSeconds: 60,
    isSimulated: true,
    rangeBasis,
    truthExplanation: 'Deterministic Phase 1 seed range; this is not live ISS telemetry.',
  });
}

function epsFailure(
  id: string,
  name: string,
  trigger: string,
  effects: string[],
  evidence: EvidenceRecord[],
  truthClass: EpsTruthClass,
  sourceClaimIds: readonly string[],
  mitigationReferences: string[],
  truthExplanation: string,
): GraphNode {
  return epsNode(id, 'FailureScenario', name, 'FailureScenario', evidence, truthClass, 'configuration-limited', sourceClaimIds, {
    trigger,
    effects,
    mitigations: [],
    severity: 'high',
    mitigationReferences,
    truthExplanation,
  });
}

type EpsEdgeOptions = {
  evidence: EvidenceRecord[];
  truthClass: EpsTruthClass;
  applicability: EpsApplicability;
  sourceClaimIds: readonly string[];
  rationale: string;
  assumptions?: string[];
};

function epsEdge(id: string, source: string, target: string, relationship: GraphEdge['relationship'], options: EpsEdgeOptions): GraphEdge {
  const assumptions = options.assumptions ?? [];
  return GraphEdgeSchema.parse({
    id,
    source,
    target,
    relationship,
    label: relationship.replace(/_/g, ' '),
    evidence: options.evidence,
    truthClass: options.truthClass,
    applicability: options.applicability,
    rationale: options.rationale,
    assumptions,
    direction: 'directed',
    properties: epsMetadata(options.truthClass, options.applicability, options.sourceClaimIds, {
      rationale: options.rationale,
      assumptions,
      ...(options.truthClass === 'documented' ? {} : { truthExplanation: options.rationale }),
    }),
  });
}

const currentArrayEvidence = epsEvidence('evidence-eps-new-solar-arrays', 'evidence-eps-assembly-elements', 'evidence-eps-rosa-impact');
const currentRosaEvidence = epsEvidence('evidence-eps-new-solar-arrays', 'evidence-eps-rosa-impact');
const currentSystemEvidence = epsEvidence('evidence-eps-new-solar-arrays', 'evidence-eps-assembly-elements', 'evidence-eps-rosa-impact');
const historicalArchitectureEvidence = epsEvidence('evidence-eps-reference-guide');
const historicalBatteryEvidence = epsEvidence('evidence-eps-reference-guide', 'evidence-eps-li-ion');
const historicalChannelEvidence = epsEvidence('evidence-eps-reference-guide', 'evidence-eps-model-validation');

export const epsNodes: GraphNode[] = [
  epsNode(epsSystemIds.system, 'System', 'Electrical Power System', 'System', currentSystemEvidence, 'documented', 'current', ['eps-current-001', 'eps-current-002', 'eps-current-003', 'eps-current-004', 'eps-current-005'], {
    systemCode: 'EPS',
    scope: 'Generation, storage, power management and distribution (PMAD)',
    truthExplanation: 'System boundary follows the reviewed current array context and historical EPS architecture source.',
  }),
  epsNode(epsSystemIds.generation, 'Subsystem', 'EPS Generation', 'Subsystem', currentArrayEvidence, 'documented', 'current', ['eps-current-001', 'eps-current-002', 'eps-current-003'], {
    systemId: epsSystemIds.system,
    function: 'Solar-array generation and channel input',
  }),
  epsNode(epsSystemIds.storage, 'Subsystem', 'EPS Storage', 'Subsystem', historicalBatteryEvidence, 'documented', 'historical', ['eps-historical-001', 'eps-historical-003', 'eps-historical-004'], {
    systemId: epsSystemIds.system,
    function: 'Battery storage and chemistry transition context',
  }),
  epsNode(epsSystemIds.pmad, 'Subsystem', 'EPS Power Management and Distribution', 'Subsystem', historicalChannelEvidence, 'documented', 'historical', ['eps-historical-001', 'eps-historical-002', 'eps-historical-005'], {
    systemId: epsSystemIds.system,
    function: 'Power-channel routing and station distribution context',
  }),

  epsComponent('component-eps-legacy-solar-array-wings', 'Solar Panels (8)', epsSystemIds.generation, currentArrayEvidence, 'documented', 'current', ['eps-current-001', 'eps-current-004'], { assetType: 'SAW', quantity: 8, quantityUnit: 'array wings', sourceTerminology: 'legacy solar arrays' }),
  epsComponent('component-eps-irosa-augmentation', 'iROSA Solar Panels (6)', epsSystemIds.generation, currentRosaEvidence, 'documented', 'current', ['eps-current-002', 'eps-current-003', 'eps-current-005'], { assetType: 'iROSA', quantity: 6, quantityUnit: 'array groups', sourceTerminology: 'iROSA augmentation group' }),
  epsComponent('component-eps-power-channel-model', 'Historical EPS Power Channel Model', epsSystemIds.generation, historicalChannelEvidence, 'documented', 'historical', ['eps-historical-005', 'eps-historical-001'], { assetType: 'power-channel', topologyStatus: 'historical-model-context' }),

  epsComponent('component-eps-battery-storage', 'Battery Energy Storage', epsSystemIds.storage, historicalBatteryEvidence, 'documented', 'historical', ['eps-historical-001', 'eps-historical-003'], { assetType: 'battery-set', chemistry: 'mixed historical context' }),
  epsComponent('component-eps-ni-h2-battery-set', 'Ni-H2 Battery Set (Historical)', epsSystemIds.storage, historicalBatteryEvidence, 'documented', 'historical', ['eps-historical-003', 'eps-historical-004'], { assetType: 'battery', chemistry: 'Ni-H2' }),
  epsComponent('component-eps-li-ion-battery-replacement', 'Li-ion Battery Replacement Program', epsSystemIds.storage, epsEvidence('evidence-eps-li-ion'), 'documented', 'configuration-limited', ['eps-historical-004'], { assetType: 'battery-transition', chemistry: 'Li-ion', transitionStatus: 'documented replacement history; inventory not asserted' }),

  epsComponent('component-eps-dcsu', 'DC Switching Unit (DCSU)', epsSystemIds.pmad, historicalArchitectureEvidence, 'documented', 'historical', ['eps-historical-001', 'eps-historical-002'], { assetType: 'DCSU' }),
  epsComponent('component-eps-mbsu', 'Main Bus Switching Unit (MBSU)', epsSystemIds.pmad, historicalArchitectureEvidence, 'documented', 'historical', ['eps-historical-001', 'eps-historical-002'], { assetType: 'MBSU' }),
  epsComponent('component-eps-rpcm', 'Remote Power Controller Module (RPCM)', epsSystemIds.pmad, historicalArchitectureEvidence, 'documented', 'historical', ['eps-historical-001', 'eps-historical-002'], { assetType: 'RPCM' }),
  epsComponent('component-eps-distribution-channel-model', 'Historical Distribution Channel Model', epsSystemIds.pmad, historicalChannelEvidence, 'documented', 'historical', ['eps-historical-005'], { assetType: 'distribution-channel', topologyStatus: 'historical-model-context' }),
  epsComponent('component-eps-module-rack-context', 'Module and Rack Context (Secondary)', epsSystemIds.pmad, epsEvidence('evidence-eps-elements-secondary'), 'documented', 'historical', ['eps-historical-006'], { assetType: 'module-rack-context', spatialGranularity: 'module-level-only', equipmentLocationClaim: false }),

  epsResource('resource-eps-station-load-capacity', 'Bounded Station Load Capacity', 'kW', epsEvidence('evidence-eps-assembly-elements', 'evidence-eps-reference-guide'), 'inferred', 'configuration-limited', ['eps-current-004', 'eps-historical-001'], { resourceType: 'capacity', truthExplanation: 'An abstract station-level sink is inferred from current station-element context and the documented EPS function boundary; no named rack load is claimed.' }),
  epsResource('resource-eps-battery-energy', 'Battery Stored Energy Context', 'kWh', historicalBatteryEvidence, 'documented', 'historical', ['eps-historical-003', 'eps-historical-004'], { resourceType: 'capacity', truthExplanation: 'Chemistry and transition context are documented; capacity and state of charge are intentionally not asserted.' }),

  epsRequirement('requirement-eps-architecture-boundary', 'EPS Functional Boundary', 'The reviewed EPS slice shall keep generation, storage, and power management/distribution as separate subsystem boundaries.', historicalArchitectureEvidence, 'documented', 'historical', ['eps-historical-001']),
  epsRequirement('requirement-eps-applicability-filter', 'Current and Historical Separation', 'Historical EPS architecture shall not be returned as current hardware without an explicit applicability filter.', epsEvidence('evidence-eps-new-solar-arrays', 'evidence-eps-assembly-elements', 'evidence-eps-rosa-impact', 'evidence-eps-reference-guide'), 'inferred', 'configuration-limited', ['eps-current-001', 'eps-current-002', 'eps-historical-001'], { truthExplanation: 'This graph contract is inferred from the source manifest applicability rule and the current/historical source split.' }),
  epsRequirement('requirement-eps-battery-transition', 'Battery Chemistry Transition Traceability', 'Ni-H2 to Li-ion storage records shall remain labeled as transition history unless a current inventory source is added.', epsEvidence('evidence-eps-li-ion'), 'documented', 'historical', ['eps-historical-004']),

  epsTelemetry('telemetry-eps-array-output', 'EPS Array Output (Simulated)', 'eps_array_output', 'kW', 0, 120, epsEvidence('evidence-eps-new-solar-arrays', 'evidence-eps-assembly-elements', 'evidence-eps-rosa-impact', 'evidence-simulated-telemetry'), ['eps-current-001', 'eps-current-002'], 'current array-count and augmentation context'),
  epsTelemetry('telemetry-eps-channel-current', 'EPS Power Channel Current (Simulated)', 'eps_channel_current', 'A', 0, 200, epsEvidence('evidence-eps-model-validation', 'evidence-simulated-telemetry'), ['eps-historical-005'], 'historical channel model topology'),
  epsTelemetry('telemetry-eps-battery-state-of-charge', 'Battery State of Charge (Simulated)', 'eps_battery_soc', '%', 0, 100, epsEvidence('evidence-eps-li-ion', 'evidence-simulated-telemetry'), ['eps-historical-004'], 'battery replacement context; no live inventory claim'),
  epsTelemetry('telemetry-eps-bus-voltage', 'EPS Bus Voltage (Simulated)', 'eps_bus_voltage', 'V', 100, 140, epsEvidence('evidence-eps-reference-guide', 'evidence-simulated-telemetry'), ['eps-historical-001', 'eps-historical-002'], 'historical EPS architecture terminology'),

  epsFailure('failure-eps-power-channel-unavailable', 'Power Channel Unavailable', 'a reviewed power channel is unavailable', ['generation cannot reach the bounded distribution path'], epsEvidence('evidence-eps-model-validation', 'evidence-eps-new-solar-arrays', 'evidence-eps-rosa-impact'), 'inferred', ['eps-historical-005', 'eps-current-003'], ['requirement-eps-architecture-boundary'], 'Scenario effect is a bounded inference over the documented channel-model and augmentation relationship.'),
  epsFailure('failure-eps-battery-storage-unavailable', 'Battery Storage Unavailable', 'battery storage path is unavailable', ['storage contribution is unavailable for the modeled path'], historicalBatteryEvidence, 'inferred', ['eps-historical-003', 'eps-historical-004'], ['requirement-eps-battery-transition'], 'Scenario effect is a bounded inference over documented storage and chemistry-transition context.'),
  epsFailure('failure-eps-distribution-unit-unavailable', 'Distribution Unit Unavailable', 'DCSU, MBSU, or RPCM path is unavailable', ['the modeled station load path is interrupted'], historicalChannelEvidence, 'inferred', ['eps-historical-002', 'eps-historical-005'], ['requirement-eps-architecture-boundary'], 'Scenario effect is a bounded inference; the source set does not establish a certified current circuit.'),
];

export const epsEdges: GraphEdge[] = [
  epsEdge('edge-eps-system-generation', epsSystemIds.system, epsSystemIds.generation, 'CONTAINS', { evidence: currentArrayEvidence, truthClass: 'documented', applicability: 'current', sourceClaimIds: ['eps-current-001', 'eps-current-002', 'eps-current-003'], rationale: 'Current array source identifies the generation context.' }),
  epsEdge('edge-eps-system-storage', epsSystemIds.system, epsSystemIds.storage, 'CONTAINS', { evidence: historicalArchitectureEvidence, truthClass: 'documented', applicability: 'historical', sourceClaimIds: ['eps-historical-001', 'eps-historical-003'], rationale: 'Historical EPS source defines storage as a subsystem boundary.' }),
  epsEdge('edge-eps-system-pmad', epsSystemIds.system, epsSystemIds.pmad, 'CONTAINS', { evidence: historicalArchitectureEvidence, truthClass: 'documented', applicability: 'historical', sourceClaimIds: ['eps-historical-001', 'eps-historical-002'], rationale: 'Historical EPS source defines power management and distribution as a subsystem boundary.' }),
  epsEdge('edge-eps-generation-saw', epsSystemIds.generation, 'component-eps-legacy-solar-array-wings', 'CONTAINS', { evidence: currentArrayEvidence, truthClass: 'documented', applicability: 'current', sourceClaimIds: ['eps-current-001', 'eps-current-004'], rationale: 'NASA current-context source documents the legacy array fleet.' }),
  epsEdge('edge-eps-generation-irosa', epsSystemIds.generation, 'component-eps-irosa-augmentation', 'CONTAINS', { evidence: currentRosaEvidence, truthClass: 'documented', applicability: 'current', sourceClaimIds: ['eps-current-002', 'eps-current-003', 'eps-current-005'], rationale: 'NASA current-context sources document iROSA augmentation.' }),
  epsEdge('edge-eps-generation-channel', epsSystemIds.generation, 'component-eps-power-channel-model', 'CONTAINS', { evidence: historicalChannelEvidence, truthClass: 'documented', applicability: 'historical', sourceClaimIds: ['eps-historical-001', 'eps-historical-005'], rationale: 'Historical model source supplies bounded channel topology context.' }),
  epsEdge('edge-eps-storage-battery', epsSystemIds.storage, 'component-eps-battery-storage', 'CONTAINS', { evidence: historicalBatteryEvidence, truthClass: 'documented', applicability: 'historical', sourceClaimIds: ['eps-historical-001', 'eps-historical-003'], rationale: 'Historical EPS guide defines battery storage.' }),
  epsEdge('edge-eps-storage-ni-h2', epsSystemIds.storage, 'component-eps-ni-h2-battery-set', 'CONTAINS', { evidence: historicalBatteryEvidence, truthClass: 'documented', applicability: 'historical', sourceClaimIds: ['eps-historical-003', 'eps-historical-004'], rationale: 'Battery status source documents Ni-H2 replacement history.' }),
  epsEdge('edge-eps-storage-li-ion', epsSystemIds.storage, 'component-eps-li-ion-battery-replacement', 'CONTAINS', { evidence: epsEvidence('evidence-eps-li-ion'), truthClass: 'documented', applicability: 'configuration-limited', sourceClaimIds: ['eps-historical-004'], rationale: 'Battery status source documents a chemistry transition, not a live inventory.' }),
  epsEdge('edge-eps-pmad-dcsu', epsSystemIds.pmad, 'component-eps-dcsu', 'CONTAINS', { evidence: historicalArchitectureEvidence, truthClass: 'documented', applicability: 'historical', sourceClaimIds: ['eps-historical-001', 'eps-historical-002'], rationale: 'Historical EPS guide names the DCSU.' }),
  epsEdge('edge-eps-pmad-mbsu', epsSystemIds.pmad, 'component-eps-mbsu', 'CONTAINS', { evidence: historicalArchitectureEvidence, truthClass: 'documented', applicability: 'historical', sourceClaimIds: ['eps-historical-001', 'eps-historical-002'], rationale: 'Historical EPS guide names the MBSU.' }),
  epsEdge('edge-eps-pmad-rpcm', epsSystemIds.pmad, 'component-eps-rpcm', 'CONTAINS', { evidence: historicalArchitectureEvidence, truthClass: 'documented', applicability: 'historical', sourceClaimIds: ['eps-historical-001', 'eps-historical-002'], rationale: 'Historical EPS guide names the RPCM.' }),
  epsEdge('edge-eps-pmad-channel', epsSystemIds.pmad, 'component-eps-distribution-channel-model', 'CONTAINS', { evidence: historicalChannelEvidence, truthClass: 'documented', applicability: 'historical', sourceClaimIds: ['eps-historical-005'], rationale: 'Historical model-validation source supplies distribution-channel context.' }),
  epsEdge('edge-eps-pmad-module-context', epsSystemIds.pmad, 'component-eps-module-rack-context', 'CONTAINS', { evidence: epsEvidence('evidence-eps-elements-secondary'), truthClass: 'documented', applicability: 'historical', sourceClaimIds: ['eps-historical-006'], rationale: 'Secondary source is retained only as module/rack terminology context.' }),

  epsEdge('edge-eps-saw-generates-channel', 'component-eps-legacy-solar-array-wings', 'component-eps-power-channel-model', 'GENERATES', { evidence: epsEvidence('evidence-eps-assembly-elements', 'evidence-eps-rosa-impact', 'evidence-eps-model-validation'), truthClass: 'inferred', applicability: 'configuration-limited', sourceClaimIds: ['eps-current-001', 'eps-historical-005'], rationale: 'Array generation feeding a modeled channel is a bounded inference; no current channel assignment is claimed.', assumptions: ['Channel topology is a historical model context, not a certified current circuit.'] }),
  epsEdge('edge-eps-irosa-augments-saw', 'component-eps-irosa-augmentation', 'component-eps-legacy-solar-array-wings', 'DEPENDS_ON', { evidence: currentRosaEvidence, truthClass: 'documented', applicability: 'current', sourceClaimIds: ['eps-current-002', 'eps-current-003', 'eps-current-005'], rationale: 'NASA describes iROSAs as augmentation to the existing legacy array generation.' }),
  epsEdge('edge-eps-irosa-generates-channel', 'component-eps-irosa-augmentation', 'component-eps-power-channel-model', 'GENERATES', { evidence: epsEvidence('evidence-eps-rosa-impact', 'evidence-eps-model-validation'), truthClass: 'inferred', applicability: 'configuration-limited', sourceClaimIds: ['eps-current-003', 'eps-historical-005'], rationale: 'The relationship is a bounded power-flow interpretation, not an asserted individual channel assignment.', assumptions: ['No individual iROSA channel is published in the approved claim set.'] }),
  epsEdge('edge-eps-channel-dcsu', 'component-eps-power-channel-model', 'component-eps-dcsu', 'ROUTES_THROUGH', { evidence: historicalChannelEvidence, truthClass: 'documented', applicability: 'historical', sourceClaimIds: ['eps-historical-002', 'eps-historical-005'], rationale: 'Historical EPS architecture and model-validation sources support this bounded PMAD path.' }),
  epsEdge('edge-eps-dcsu-mbsu', 'component-eps-dcsu', 'component-eps-mbsu', 'ROUTES_THROUGH', { evidence: historicalArchitectureEvidence, truthClass: 'documented', applicability: 'historical', sourceClaimIds: ['eps-historical-001', 'eps-historical-002'], rationale: 'Historical source names the DCSU and MBSU in the PMAD architecture.' }),
  epsEdge('edge-eps-mbsu-rpcm', 'component-eps-mbsu', 'component-eps-rpcm', 'DISTRIBUTES_TO', { evidence: historicalArchitectureEvidence, truthClass: 'documented', applicability: 'historical', sourceClaimIds: ['eps-historical-001', 'eps-historical-002'], rationale: 'Historical source names the MBSU and RPCM in the distribution architecture.' }),
  epsEdge('edge-eps-rpcm-load', 'component-eps-rpcm', 'resource-eps-station-load-capacity', 'POWERS', { evidence: epsEvidence('evidence-eps-reference-guide', 'evidence-eps-assembly-elements'), truthClass: 'inferred', applicability: 'configuration-limited', sourceClaimIds: ['eps-historical-001', 'eps-current-004'], rationale: 'An abstract station-level sink bounds the source-supported distribution path without inventing a named rack load.', assumptions: ['No equipment-level station load is asserted.'] }),
  epsEdge('edge-eps-battery-charges-channel', 'component-eps-battery-storage', 'component-eps-power-channel-model', 'CHARGES', { evidence: historicalArchitectureEvidence, truthClass: 'documented', applicability: 'historical', sourceClaimIds: ['eps-historical-001', 'eps-historical-003'], rationale: 'Historical EPS source documents storage in the power architecture; charge direction remains bounded to that context.' }),
  epsEdge('edge-eps-channel-battery', 'component-eps-power-channel-model', 'component-eps-battery-storage', 'SUPPLIES', { evidence: historicalArchitectureEvidence, truthClass: 'documented', applicability: 'historical', sourceClaimIds: ['eps-historical-001', 'eps-historical-003'], rationale: 'Historical EPS source documents solar-array generation and battery storage as coupled functions.' }),
  epsEdge('edge-eps-battery-ni-h2', 'component-eps-battery-storage', 'component-eps-ni-h2-battery-set', 'CONTAINS', { evidence: historicalBatteryEvidence, truthClass: 'documented', applicability: 'historical', sourceClaimIds: ['eps-historical-003', 'eps-historical-004'], rationale: 'Battery status source records the historical Ni-H2 set.' }),
  epsEdge('edge-eps-battery-li-ion', 'component-eps-battery-storage', 'component-eps-li-ion-battery-replacement', 'DEPENDS_ON', { evidence: epsEvidence('evidence-eps-li-ion'), truthClass: 'documented', applicability: 'configuration-limited', sourceClaimIds: ['eps-historical-004'], rationale: 'Battery status source records a transition to Li-ion replacement units.' }),

  epsEdge('edge-eps-architecture-requirement', epsSystemIds.system, 'requirement-eps-architecture-boundary', 'HAS_REQUIREMENT', { evidence: historicalArchitectureEvidence, truthClass: 'documented', applicability: 'historical', sourceClaimIds: ['eps-historical-001'], rationale: 'The requirement preserves the source-defined EPS function boundary.' }),
  epsEdge('edge-eps-filter-requirement', epsSystemIds.system, 'requirement-eps-applicability-filter', 'HAS_REQUIREMENT', { evidence: epsEvidence('evidence-eps-new-solar-arrays', 'evidence-eps-assembly-elements', 'evidence-eps-reference-guide'), truthClass: 'inferred', applicability: 'configuration-limited', sourceClaimIds: ['eps-current-001', 'eps-historical-001'], rationale: 'Applicability separation is an explicit project contract inferred from the source partitions.' }),
  epsEdge('edge-eps-transition-requirement', epsSystemIds.storage, 'requirement-eps-battery-transition', 'HAS_REQUIREMENT', { evidence: epsEvidence('evidence-eps-li-ion'), truthClass: 'documented', applicability: 'historical', sourceClaimIds: ['eps-historical-004'], rationale: 'The battery report provides the chemistry-transition traceability requirement.' }),

  epsEdge('edge-eps-array-telemetry', 'component-eps-legacy-solar-array-wings', 'telemetry-eps-array-output', 'HAS_TELEMETRY', { evidence: epsEvidence('evidence-eps-new-solar-arrays', 'evidence-eps-assembly-elements', 'evidence-eps-rosa-impact', 'evidence-simulated-telemetry'), truthClass: 'simulated', applicability: 'configuration-limited', sourceClaimIds: ['eps-current-001', 'eps-current-002'], rationale: 'The channel is a deterministic simulation marker derived from source context.' }),
  epsEdge('edge-eps-channel-telemetry', 'component-eps-power-channel-model', 'telemetry-eps-channel-current', 'HAS_TELEMETRY', { evidence: epsEvidence('evidence-eps-model-validation', 'evidence-simulated-telemetry'), truthClass: 'simulated', applicability: 'configuration-limited', sourceClaimIds: ['eps-historical-005'], rationale: 'The channel is a deterministic simulation marker; no live current is claimed.' }),
  epsEdge('edge-eps-battery-telemetry', 'component-eps-battery-storage', 'telemetry-eps-battery-state-of-charge', 'HAS_TELEMETRY', { evidence: epsEvidence('evidence-eps-li-ion', 'evidence-simulated-telemetry'), truthClass: 'simulated', applicability: 'configuration-limited', sourceClaimIds: ['eps-historical-004'], rationale: 'The channel is a deterministic simulation marker; no live SOC is claimed.' }),
  epsEdge('edge-eps-bus-telemetry', 'component-eps-mbsu', 'telemetry-eps-bus-voltage', 'HAS_TELEMETRY', { evidence: epsEvidence('evidence-eps-reference-guide', 'evidence-simulated-telemetry'), truthClass: 'simulated', applicability: 'configuration-limited', sourceClaimIds: ['eps-historical-001', 'eps-historical-002'], rationale: 'The channel is a deterministic simulation marker; no live bus voltage is claimed.' }),
  epsEdge('edge-eps-array-monitor', 'telemetry-eps-array-output', 'component-eps-legacy-solar-array-wings', 'MONITORS', { evidence: epsEvidence('evidence-eps-new-solar-arrays', 'evidence-eps-assembly-elements', 'evidence-eps-rosa-impact', 'evidence-simulated-telemetry'), truthClass: 'simulated', applicability: 'configuration-limited', sourceClaimIds: ['eps-current-001', 'eps-current-002'], rationale: 'Simulation channel monitors the bounded array entity.' }),
  epsEdge('edge-eps-channel-monitor', 'telemetry-eps-channel-current', 'component-eps-power-channel-model', 'MONITORS', { evidence: epsEvidence('evidence-eps-model-validation', 'evidence-simulated-telemetry'), truthClass: 'simulated', applicability: 'configuration-limited', sourceClaimIds: ['eps-historical-005'], rationale: 'Simulation channel monitors the historical channel-model context.' }),
  epsEdge('edge-eps-battery-monitor', 'telemetry-eps-battery-state-of-charge', 'component-eps-battery-storage', 'MONITORS', { evidence: epsEvidence('evidence-eps-li-ion', 'evidence-simulated-telemetry'), truthClass: 'simulated', applicability: 'configuration-limited', sourceClaimIds: ['eps-historical-004'], rationale: 'Simulation channel monitors storage context.' }),
  epsEdge('edge-eps-bus-monitor', 'telemetry-eps-bus-voltage', 'component-eps-mbsu', 'MONITORS', { evidence: epsEvidence('evidence-eps-reference-guide', 'evidence-simulated-telemetry'), truthClass: 'simulated', applicability: 'configuration-limited', sourceClaimIds: ['eps-historical-001', 'eps-historical-002'], rationale: 'Simulation channel monitors the historical MBSU context.' }),

  epsEdge('edge-eps-failure-channel', 'component-eps-power-channel-model', 'failure-eps-power-channel-unavailable', 'HAS_FAILURE_MODE', { evidence: epsEvidence('evidence-eps-model-validation', 'evidence-simulated-telemetry'), truthClass: 'inferred', applicability: 'configuration-limited', sourceClaimIds: ['eps-historical-005'], rationale: 'Bounded scenario is linked to the reviewed channel model.' }),
  epsEdge('edge-eps-failure-battery', 'component-eps-battery-storage', 'failure-eps-battery-storage-unavailable', 'HAS_FAILURE_MODE', { evidence: historicalBatteryEvidence, truthClass: 'inferred', applicability: 'configuration-limited', sourceClaimIds: ['eps-historical-003', 'eps-historical-004'], rationale: 'Bounded scenario is linked to reviewed storage history.' }),
  epsEdge('edge-eps-failure-distribution', 'component-eps-rpcm', 'failure-eps-distribution-unit-unavailable', 'HAS_FAILURE_MODE', { evidence: historicalChannelEvidence, truthClass: 'inferred', applicability: 'configuration-limited', sourceClaimIds: ['eps-historical-002', 'eps-historical-005'], rationale: 'Bounded scenario is linked to reviewed distribution context.' }),
];

export const epsSeedGraph: GraphSnapshot = GraphSnapshotSchema.parse({ nodes: epsNodes, edges: epsEdges });

export type EpsDataQualityReport = {
  valid: boolean;
  errors: string[];
  counts: { nodes: number; edges: number; components: number; resources: number; requirements: number; telemetry: number; failures: number; historical: number; current: number; configurationLimited: number };
};

const validEpsTruthClass = new Set<string>(epsTruthClasses);
const validEpsApplicability = new Set<string>(epsApplicabilityStatuses);
const atmosphereIds = new Set([...eclssSeedGraph.nodes.map((item) => item.id), ...eclssSeedGraph.edges.map((item) => item.id)]);

/** Validate EPS independently from the Atmosphere quality contract.  The
 * optional claim check is disabled for filtered snapshots because a current
 * view intentionally omits historical claims; the complete seed uses the
 * default strict check. */
export function validateEpsGraph(graph: GraphSnapshot = epsSeedGraph, options: { requireAllApprovedClaims?: boolean } = {}): EpsDataQualityReport {
  const errors: string[] = [];
  const nodeIds = new Set<string>();
  const edgeIds = new Set<string>();
  const nodeById = new Map(graph.nodes.map((item) => [item.id, item]));
  const referencedClaims = new Set<string>();

  for (const item of graph.nodes) {
    if (!DomainId.safeParse(item.id).success) errors.push(`node ${item.id} is not a kebab-case domain ID`);
    if (atmosphereIds.has(item.id)) errors.push(`EPS identifier collides with Atmosphere identifier: ${item.id}`);
    if (nodeIds.has(item.id)) errors.push(`duplicate EPS node ID: ${item.id}`);
    nodeIds.add(item.id);
    if (item.evidence.length === 0) errors.push(`EPS node ${item.id} has no evidence`);
    for (const record of item.evidence) {
      if (!byEvidenceId.has(record.id)) errors.push(`EPS node ${item.id} references unknown evidence ${record.id}`);
      if (!record.locator) errors.push(`EPS node ${item.id} evidence ${record.id} has no source locator`);
    }
    const properties = item.properties;
    const truthClass = properties.truthClass;
    const applicability = properties.applicability;
    if (typeof truthClass !== 'string' || !validEpsTruthClass.has(truthClass)) errors.push(`EPS node ${item.id} has invalid truthClass`);
    if (typeof applicability !== 'string' || !validEpsApplicability.has(applicability)) errors.push(`EPS node ${item.id} has invalid applicability`);
    if (item.truthClass !== undefined && item.truthClass !== truthClass) errors.push(`EPS node ${item.id} truthClass metadata is inconsistent`);
    if (item.applicability !== undefined && item.applicability !== applicability) errors.push(`EPS node ${item.id} applicability metadata is inconsistent`);
    if (properties.reviewStatus !== 'reviewed') errors.push(`EPS node ${item.id} is not reviewed`);
    const sourceClaimIds = properties.sourceClaimIds;
    if (!Array.isArray(sourceClaimIds) || sourceClaimIds.length === 0) errors.push(`EPS node ${item.id} has no source claim IDs`);
    else for (const claimId of sourceClaimIds) {
      if (!approvedEpsClaimSet.has(String(claimId))) errors.push(`EPS node ${item.id} references an unapproved claim ID: ${String(claimId)}`);
      else {
        referencedClaims.add(String(claimId));
        const claim = epsClaimRegistry.find((candidate) => candidate.id === String(claimId));
        if (claim && !item.evidence.some((record) => record.id === claim.evidenceId)) errors.push(`EPS node ${item.id} claim ${String(claimId)} is not linked to its claim evidence ${claim.evidenceId}`);
        if (claim && (applicability === 'current' || applicability === 'historical') && claim.applicability !== applicability) errors.push(`EPS node ${item.id} mixes ${applicability} applicability with ${claim.applicability} claim ${String(claimId)}`);
      }
    }
    if ((truthClass === 'inferred' || truthClass === 'simulated' || truthClass === 'illustrative') && typeof properties.truthExplanation !== 'string') errors.push(`EPS node ${item.id} requires a truthExplanation for ${truthClass} data`);
    if (truthClass === 'simulated' && !item.evidence.some((record) => record.kind === 'simulation')) errors.push(`EPS node ${item.id} simulated data lacks simulation evidence`);
    if (item.entityType === 'Subsystem' && (typeof properties.systemId !== 'string' || nodeById.get(String(properties.systemId))?.entityType !== 'System')) errors.push(`EPS subsystem ${item.id} has an unknown system owner`);
    if (item.entityType === 'Component' && (typeof properties.subsystemId !== 'string' || nodeById.get(String(properties.subsystemId))?.entityType !== 'Subsystem')) errors.push(`EPS component ${item.id} has an unknown subsystem owner`);
    if (item.entityType === 'Resource' && (typeof properties.subsystemId !== 'string' || nodeById.get(String(properties.subsystemId))?.entityType !== 'Subsystem')) errors.push(`EPS resource ${item.id} has an unknown subsystem owner`);
    if (properties.spatial !== undefined && (!properties.spatial || typeof properties.spatial !== 'object' || typeof (properties.spatial as Record<string, unknown>).sourceLocator !== 'string')) errors.push(`EPS node ${item.id} has an equipment-level spatial claim without a source locator`);
  }

  for (const item of graph.edges) {
    if (!DomainId.safeParse(item.id).success) errors.push(`edge ${item.id} is not a kebab-case domain ID`);
    if (atmosphereIds.has(item.id)) errors.push(`EPS identifier collides with Atmosphere identifier: ${item.id}`);
    if (edgeIds.has(item.id)) errors.push(`duplicate EPS edge ID: ${item.id}`);
    edgeIds.add(item.id);
    if (!nodeById.has(item.source) || !nodeById.has(item.target)) errors.push(`EPS edge ${item.id} has an unknown endpoint`);
    if (item.evidence.length === 0) errors.push(`EPS edge ${item.id} has no evidence`);
    for (const record of item.evidence) {
      if (!byEvidenceId.has(record.id)) errors.push(`EPS edge ${item.id} references unknown evidence ${record.id}`);
      if (!record.locator) errors.push(`EPS edge ${item.id} evidence ${record.id} has no source locator`);
    }
    const truthClass = item.properties.truthClass;
    const applicability = item.properties.applicability;
    if (typeof truthClass !== 'string' || !validEpsTruthClass.has(truthClass)) errors.push(`EPS edge ${item.id} has invalid truthClass`);
    if (typeof applicability !== 'string' || !validEpsApplicability.has(applicability)) errors.push(`EPS edge ${item.id} has invalid applicability`);
    if (item.truthClass !== undefined && item.truthClass !== truthClass) errors.push(`EPS edge ${item.id} truthClass metadata is inconsistent`);
    if (item.applicability !== undefined && item.applicability !== applicability) errors.push(`EPS edge ${item.id} applicability metadata is inconsistent`);
    if (item.properties.reviewStatus !== 'reviewed') errors.push(`EPS edge ${item.id} is not reviewed`);
    const sourceClaimIds = item.properties.sourceClaimIds;
    if (!Array.isArray(sourceClaimIds) || sourceClaimIds.length === 0) errors.push(`EPS edge ${item.id} has no source claim IDs`);
    else for (const claimId of sourceClaimIds) {
      if (!approvedEpsClaimSet.has(String(claimId))) errors.push(`EPS edge ${item.id} references an unapproved claim ID: ${String(claimId)}`);
      else {
        referencedClaims.add(String(claimId));
        const claim = epsClaimRegistry.find((candidate) => candidate.id === String(claimId));
        if (claim && !item.evidence.some((record) => record.id === claim.evidenceId)) errors.push(`EPS edge ${item.id} claim ${String(claimId)} is not linked to its claim evidence ${claim.evidenceId}`);
        if (claim && (applicability === 'current' || applicability === 'historical') && claim.applicability !== applicability) errors.push(`EPS edge ${item.id} mixes ${applicability} applicability with ${claim.applicability} claim ${String(claimId)}`);
      }
    }
    if ((truthClass === 'inferred' || truthClass === 'simulated' || truthClass === 'illustrative') && typeof item.properties.truthExplanation !== 'string') errors.push(`EPS edge ${item.id} requires a truthExplanation for ${truthClass} data`);
  }

  if (options.requireAllApprovedClaims !== false) for (const claimId of approvedEpsClaimIds) if (!referencedClaims.has(claimId)) errors.push(`unreferenced EPS claim: ${claimId}`);
  const counts = {
    nodes: graph.nodes.length,
    edges: graph.edges.length,
    components: graph.nodes.filter((item) => item.entityType === 'Component').length,
    resources: graph.nodes.filter((item) => item.entityType === 'Resource').length,
    requirements: graph.nodes.filter((item) => item.entityType === 'Requirement').length,
    telemetry: graph.nodes.filter((item) => item.entityType === 'TelemetryChannel').length,
    failures: graph.nodes.filter((item) => item.entityType === 'FailureScenario').length,
    historical: graph.nodes.filter((item) => item.properties.applicability === 'historical').length,
    current: graph.nodes.filter((item) => item.properties.applicability === 'current').length,
    configurationLimited: graph.nodes.filter((item) => item.properties.applicability === 'configuration-limited').length,
  };
  if (counts.nodes < 20) errors.push(`EPS catalog has ${counts.nodes} nodes; at least 20 reviewed nodes are required`);
  if (counts.edges < 30) errors.push(`EPS catalog has ${counts.edges} edges; at least 30 reviewed edges are required`);
  return { valid: errors.length === 0, errors, counts };
}

/** Return an applicability-bounded view.  The default is `current`, making it
 * impossible for callers to accidentally present historical hardware as live;
 * callers must explicitly ask for `historical`, `configuration-limited`, or
 * `all`. */
export function filterEpsGraph(options: { applicability?: EpsApplicability | 'all'; graph?: GraphSnapshot } = {}): GraphSnapshot {
  const graph = options.graph ?? epsSeedGraph;
  const applicability = options.applicability ?? 'current';
  if (applicability === 'all') return GraphSnapshotSchema.parse(graph);
  const nodes = graph.nodes.filter((item) => item.properties.applicability === applicability);
  const included = new Set(nodes.map((item) => item.id));
  const edges = graph.edges.filter((item) => included.has(item.source) && included.has(item.target));
  return GraphSnapshotSchema.parse({ nodes, edges });
}

/** Named query helper for callers that prefer a retrieval-oriented contract. */
export const getEpsGraph = filterEpsGraph;
export const selectEpsGraph = filterEpsGraph;

export const epsCurrentGraph = filterEpsGraph({ applicability: 'current' });
export const epsHistoricalGraph = filterEpsGraph({ applicability: 'historical' });

const epsQuality = validateEpsGraph(epsSeedGraph);
if (!epsQuality.valid) throw new Error(`Invalid EPS seed graph:\n${epsQuality.errors.join('\n')}`);
