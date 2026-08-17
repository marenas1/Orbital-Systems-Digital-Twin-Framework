import { ApplicabilityStatus, DomainId, EntityKind, TruthClass } from '@orbital/domain';
import { eclssSeedGraph, epsSeedGraph, evidenceRegistry, EPS_SYSTEM_ID, EPS_SUBSYSTEM_IDS as epsSubsystemIds } from '@orbital/graph-data';
import { z } from 'zod';

export const ATMOSPHERE_SYSTEM_ID = 'system-atmosphere';
export const ACS_SUBSYSTEM_ID = 'subsystem-atmosphere-control-supply';
export const AR_SUBSYSTEM_ID = 'subsystem-atmosphere-revitalization';
export const STATION_SUBSYSTEM_IDS = [ACS_SUBSYSTEM_ID, AR_SUBSYSTEM_ID] as const;
export const EPS_SUBSYSTEM_IDS = epsSubsystemIds;
export const POWER_SUBSYSTEM_IDS = [EPS_SUBSYSTEM_IDS.generation, EPS_SUBSYSTEM_IDS.storage, EPS_SUBSYSTEM_IDS.pmad] as const;

export const StationAssetKind = z.enum(['approved-asset', 'project-proxy']);
export type StationAssetKind = z.infer<typeof StationAssetKind>;
export const StationAssetStatus = z.enum(['approved', 'pending-review', 'unavailable']);
export type StationAssetStatus = z.infer<typeof StationAssetStatus>;
export const StationAssetState = z.enum(['loading', 'ready', 'unavailable', 'error']);
export type StationAssetState = z.infer<typeof StationAssetState>;

const PublicAssetPath = z.string().min(1).refine(
  (value) => value.startsWith('assets/') && !value.includes('..') && !value.startsWith('/'),
  'asset path must stay under the Vite public assets directory',
);

export const StationAssetManifest = z
  .object({
    id: DomainId,
    displayName: z.string().min(1),
    kind: StationAssetKind,
    filePath: PublicAssetPath,
    sourceUri: z.string().url().optional(),
    license: z.string().min(1),
    attribution: z.string().min(1),
    version: z.string().min(1).optional(),
    sha256: z.string().regex(/^[a-f0-9]{64}$/i).optional(),
    retrievedAt: z.string().datetime().optional(),
    units: z.enum(['meters', 'centimeters', 'unknown']),
    upAxis: z.enum(['x', 'y', 'z']),
    forwardAxis: z.enum([
      'positive-x',
      'negative-x',
      'positive-y',
      'negative-y',
      'positive-z',
      'negative-z',
    ]),
    scale: z.number().finite().positive(),
    sceneOffset: z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]).default([0, 0, 0]),
    status: StationAssetStatus,
    notes: z.string().min(1),
  })
  .superRefine((asset, context) => {
    if (asset.kind === 'approved-asset') {
      if (!asset.sourceUri) context.addIssue({ code: 'custom', path: ['sourceUri'], message: 'approved assets require a source URI' });
      if (!asset.sha256) context.addIssue({ code: 'custom', path: ['sha256'], message: 'approved assets require a SHA-256 checksum' });
      if (/project-proxy|illustrative|project-created/i.test(asset.displayName)) {
        context.addIssue({ code: 'custom', path: ['displayName'], message: 'approved asset cannot be labeled as a project proxy' });
      }
    }
    if (asset.kind === 'project-proxy' && !/project-created|orbital systems/i.test(`${asset.attribution} ${asset.notes}`)) {
      context.addIssue({ code: 'custom', path: ['attribution'], message: 'project proxies require explicit project-created attribution' });
    }
    if (asset.status === 'approved' && asset.kind === 'approved-asset' && !asset.retrievedAt) {
      context.addIssue({ code: 'custom', path: ['retrievedAt'], message: 'approved external assets require a retrieval timestamp' });
    }
  });
export type StationAssetManifest = z.infer<typeof StationAssetManifest>;

const Position = z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]);

export const StationHotspot = z.object({
  id: DomainId,
  entityId: DomainId,
  label: z.string().min(1),
  subsystemId: DomainId,
  position: Position,
  markerScale: z.number().finite().positive(),
  visibleByDefault: z.boolean(),
  rationale: z.string().min(1),
  assumptions: z.array(z.string().min(1)).min(1),
  evidenceIds: z.array(DomainId).min(1),
  /** Spatial scope is separate from graph truth: even documented function
   * claims may only justify an illustrative station-context anchor. */
  spatialScope: z.enum(['external-source-backed', 'module-level-illustrative', 'system-orientation']).default('module-level-illustrative'),
  truthClass: TruthClass.optional(),
  applicability: ApplicabilityStatus.optional(),
});
export type StationHotspot = z.infer<typeof StationHotspot>;

export const StationViewState = z.object({
  selectedHotspotId: DomainId.nullable(),
  selectedEntityId: DomainId.nullable(),
  visibleSubsystemIds: z.array(DomainId),
  highlightedEntityIds: z.array(DomainId),
  assetState: StationAssetState,
  cameraPreset: z.enum(['overview', 'atmosphere', 'custom']),
});
export type StationViewState = z.infer<typeof StationViewState>;

export const stationAssetManifest = StationAssetManifest.parse({
  id: 'station-iss-nasa-igoal',
  displayName: 'International Space Station (NASA IGOAL model)',
  kind: 'approved-asset',
  filePath: 'assets/station/iss-igoal.glb',
  sourceUri: 'https://science.nasa.gov/3d-resources/international-space-station-iss-d-igoal/',
  license: 'NASA media usage guidelines; attribution required; no implied NASA endorsement.',
  attribution: 'NASA/JSC Integrated Graphics, Operations, and Analysis Laboratory (IGOAL)',
  version: 'International Space Station (ISS) (D) (IGOAL).glb; NASA page updated 2026-05-20',
  sha256: '3b03742fb55f2a495c4a72aaa2cb175aaeff5ee38f4f42b95f92083e30a464ef',
  retrievedAt: '2026-08-14T18:21:38.000Z',
  units: 'unknown',
  upAxis: 'y',
  forwardAxis: 'positive-z',
  scale: 0.11,
  sceneOffset: [0, 0, 0],
  status: 'approved',
  notes: 'Official NASA/JSC IGOAL GLB downloaded from the NASA 3D Resources page. The model includes an IROSA material and updated roll-out solar-array geometry. Embedded textures are preserved; this is visual context, not engineering-certified geometry, and project hotspot coordinates remain illustrative.',
});

/** @deprecated Use stationAssetManifest. Retained as a compatibility alias for callers from the proxy phase. */
export const stationProxyManifest = stationAssetManifest;

const evidenceIds = new Set(evidenceRegistry.map((record) => record.id));
const graphNodeById = new Map([...eclssSeedGraph.nodes, ...epsSeedGraph.nodes].map((node) => [node.id, node]));

function hotspot(input: z.input<typeof StationHotspot>): StationHotspot {
  const parsed = StationHotspot.parse(input);
  const entity = graphNodeById.get(parsed.entityId);
  if (!entity) throw new Error(`station hotspot ${parsed.id} references unknown entity ${parsed.entityId}`);
  if (!graphNodeById.has(parsed.subsystemId) || graphNodeById.get(parsed.subsystemId)?.entityType !== 'Subsystem') {
    throw new Error(`station hotspot ${parsed.id} references unknown subsystem ${parsed.subsystemId}`);
  }
  if (parsed.evidenceIds.some((id) => !evidenceIds.has(id))) throw new Error(`station hotspot ${parsed.id} references unknown evidence`);
  return parsed;
}

const ILLUSTRATIVE_ASSUMPTION = 'Illustrative project spatial assumption; source documents support function, not this coordinate.';
export const atmosphereHotspots: StationHotspot[] = [
  // These positions are presentation anchors near the station's central
  // pressurized modules. They are intentionally close because the NASA model
  // is visual context, not an engineering-level component layout.
  hotspot({ id: 'hotspot-atmosphere-system', entityId: ATMOSPHERE_SYSTEM_ID, label: 'Atmosphere System', subsystemId: ACS_SUBSYSTEM_ID, position: [0, -1.35, 0], markerScale: 0.26, visibleByDefault: true, rationale: 'System-level orientation anchor for the scoped atmosphere workflow.', assumptions: [ILLUSTRATIVE_ASSUMPTION], evidenceIds: ['evidence-atmosphere-overview', 'evidence-ssp-51721'] }),
  hotspot({ id: 'hotspot-atmosphere-control-supply', entityId: ACS_SUBSYSTEM_ID, label: 'Atmosphere Control and Supply', subsystemId: ACS_SUBSYSTEM_ID, position: [0.48, -1.28, 0.08], markerScale: 0.2, visibleByDefault: true, rationale: 'Subsystem anchor for pressure control and gas supply components.', assumptions: [ILLUSTRATIVE_ASSUMPTION], evidenceIds: ['evidence-atmosphere-overview', 'evidence-ssp-51721'] }),
  hotspot({ id: 'hotspot-atmosphere-revitalization', entityId: AR_SUBSYSTEM_ID, label: 'Atmosphere Revitalization', subsystemId: AR_SUBSYSTEM_ID, position: [-0.48, -1.2, 0.08], markerScale: 0.2, visibleByDefault: true, rationale: 'Subsystem anchor for carbon dioxide and contaminant control components.', assumptions: [ILLUSTRATIVE_ASSUMPTION], evidenceIds: ['evidence-atmosphere-overview', 'evidence-air-architecture'] }),
  hotspot({ id: 'hotspot-oxygen-generation-assembly', entityId: 'component-oxygen-generation-assembly', label: 'Oxygen Generation Assembly', subsystemId: ACS_SUBSYSTEM_ID, position: [0.34, -0.72, 0.12], markerScale: 0.16, visibleByDefault: true, rationale: 'Reviewed OGA entity selected as the initial oxygen-production navigation point.', assumptions: [ILLUSTRATIVE_ASSUMPTION], evidenceIds: ['evidence-oga-status', 'evidence-atmosphere-overview'] }),
  hotspot({ id: 'hotspot-carbon-dioxide-removal-assembly', entityId: 'component-carbon-dioxide-removal-assembly', label: 'Carbon Dioxide Removal Assembly', subsystemId: AR_SUBSYSTEM_ID, position: [-0.34, -0.68, -0.1], markerScale: 0.16, visibleByDefault: true, rationale: 'Reviewed CDRA entity selected as the initial carbon-dioxide-control navigation point.', assumptions: [ILLUSTRATIVE_ASSUMPTION], evidenceIds: ['evidence-cdra-operations', 'evidence-cabin-quality'] }),
  hotspot({ id: 'hotspot-cabin-pressure-control', entityId: 'component-cabin-pressure-control-assembly', label: 'Cabin Pressure Control Assembly', subsystemId: ACS_SUBSYSTEM_ID, position: [0.24, -1.92, -0.1], markerScale: 0.14, visibleByDefault: true, rationale: 'Pressure-control assembly supports the atmosphere total-pressure workflow.', assumptions: [ILLUSTRATIVE_ASSUMPTION], evidenceIds: ['evidence-atmosphere-overview', 'evidence-ssp-51721'] }),
  hotspot({ id: 'hotspot-air-quality-monitor', entityId: 'component-air-quality-monitor', label: 'Air Quality Monitor', subsystemId: AR_SUBSYSTEM_ID, position: [-0.24, -1.82, 0.12], markerScale: 0.14, visibleByDefault: true, rationale: 'Air-quality monitor anchors the reviewed contaminant-monitoring workflow.', assumptions: [ILLUSTRATIVE_ASSUMPTION], evidenceIds: ['evidence-air-architecture', 'evidence-atmosphere-overview'] }),
];

export const stationHotspotCatalog = Object.freeze(atmosphereHotspots);

/**
 * External EPS landmarks are deliberately coarse station-context anchors.
 * Their positions are illustrative presentation coordinates and never claim
 * an internal rack, channel, or equipment location.  Historical PMAD and
 * storage records therefore carry an explicit module-level assumption.
 */
export const powerLandmarkCatalog: StationHotspot[] = [
  hotspot({
    id: 'landmark-eps-system',
    entityId: EPS_SYSTEM_ID,
    label: 'EPS system orientation',
    subsystemId: EPS_SUBSYSTEM_IDS.generation,
    position: [0, -0.9, 0],
    markerScale: 0.28,
    visibleByDefault: true,
    rationale: 'System-level orientation anchor for the reviewed generation, storage, and PMAD boundary.',
    assumptions: ['Illustrative system anchor; source documents do not provide a 3D equipment coordinate.'],
    evidenceIds: ['evidence-eps-new-solar-arrays', 'evidence-eps-assembly-elements'],
    // The graph/system fact is documented; this coordinate is a presentation
    // anchor and must remain explicitly illustrative.
    spatialScope: 'system-orientation', truthClass: 'illustrative', applicability: 'current',
  }),
  hotspot({
    id: 'landmark-eps-legacy-arrays',
    entityId: 'component-eps-legacy-solar-array-wings',
    label: 'Solar Panels (8)',
    subsystemId: EPS_SUBSYSTEM_IDS.generation,
    // Representative panel segment in the IGOAL presentation frame. The
    // legacy array layer sits below the iROSA layer at this truss segment.
    position: [1.85, -0.62, 4.35],
    markerScale: 0.2,
    visibleByDefault: true,
    rationale: 'External generation/truss-context landmark for the source-documented legacy array fleet.',
    assumptions: ['Representative panel-segment anchor in the NASA IGOAL mesh; no individual wing, mast, channel, or output coordinate is asserted.'],
    evidenceIds: ['evidence-eps-new-solar-arrays', 'evidence-eps-assembly-elements'],
    // Source-backed group identity does not make the project coordinate an
    // engineering location. Keep spatial truth separate from graph truth.
    spatialScope: 'external-source-backed', truthClass: 'illustrative', applicability: 'current',
  }),
  hotspot({
    id: 'landmark-eps-irosa-augmentation',
    entityId: 'component-eps-irosa-augmentation',
    label: 'iROSA Solar Panels (6)',
    subsystemId: EPS_SUBSYSTEM_IDS.generation,
    // Same representative panel segment as the legacy marker, lifted to the
    // IROSA material layer because NASA documents the arrays as mounted in
    // front of the original wings.
    position: [1.85, 0.34, 4.35],
    markerScale: 0.2,
    visibleByDefault: true,
    rationale: 'External generation landmark for the source-documented iROSA augmentation group.',
    assumptions: ['Representative iROSA panel-segment anchor in the NASA IGOAL mesh; no individual iROSA, channel, or live-output coordinate is asserted.'],
    evidenceIds: ['evidence-eps-new-solar-arrays', 'evidence-eps-rosa-impact'],
    spatialScope: 'external-source-backed', truthClass: 'illustrative', applicability: 'current',
  }),
  hotspot({
    id: 'landmark-eps-power-channel-model',
    entityId: 'component-eps-power-channel-model',
    label: 'Historical EPS power-channel model',
    subsystemId: EPS_SUBSYSTEM_IDS.pmad,
    position: [0.9, -0.22, 0.18],
    markerScale: 0.16,
    visibleByDefault: true,
    rationale: 'Channel anchor for graph navigation to the historical topology/model evidence.',
    assumptions: ['Module-level illustrative anchor only; the historical source does not locate an internal channel or rack here.', 'Visual proximity is not evidence of equipment location.'],
    evidenceIds: ['evidence-eps-reference-guide', 'evidence-eps-model-validation'],
    spatialScope: 'module-level-illustrative', truthClass: 'illustrative', applicability: 'historical',
  }),
  hotspot({
    id: 'landmark-eps-storage-context',
    entityId: 'component-eps-battery-storage',
    label: 'Battery storage transition context',
    subsystemId: EPS_SUBSYSTEM_IDS.storage,
    position: [-0.85, -0.22, 0.18],
    markerScale: 0.16,
    visibleByDefault: true,
    rationale: 'Storage landmark for historical Ni-H2 and documented Li-ion replacement context.',
    assumptions: ['Module-level illustrative anchor only; no battery rack, string, chemistry inventory, or coordinate is asserted.', 'Historical records are not current hardware without an applicability filter.'],
    evidenceIds: ['evidence-eps-reference-guide', 'evidence-eps-li-ion'],
    spatialScope: 'module-level-illustrative', truthClass: 'illustrative', applicability: 'configuration-limited',
  }),
];

/** Active EPS station context: only landmarks backed by current-source claims. */
export const currentPowerLandmarkCatalog = Object.freeze(
  powerLandmarkCatalog.filter((item) => item.applicability === 'current'),
);

export function validatePowerLandmarkCatalog(catalog: readonly StationHotspot[] = powerLandmarkCatalog): { valid: boolean; errors: string[] } {
  const report = validateHotspotCatalog(catalog);
  const errors = [...report.errors];
  for (const item of catalog) {
    if (item.truthClass !== 'illustrative') errors.push(`EPS landmark ${item.id} must mark its spatial coordinate illustrative`);
    if (!item.applicability) errors.push(`EPS landmark ${item.id} must declare applicability`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateHotspotCatalog(catalog: readonly StationHotspot[] = stationHotspotCatalog): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const ids = new Set<string>();
  const entities = new Set<string>();
  for (const candidate of catalog) {
    const parsed = StationHotspot.safeParse(candidate);
    if (!parsed.success) { errors.push(`invalid hotspot ${candidate.id ?? 'unknown'}`); continue; }
    if (ids.has(parsed.data.id)) errors.push(`duplicate hotspot ID ${parsed.data.id}`);
    if (entities.has(parsed.data.entityId)) errors.push(`duplicate hotspot entity ${parsed.data.entityId}`);
    ids.add(parsed.data.id);
    entities.add(parsed.data.entityId);
    if (!graphNodeById.has(parsed.data.entityId)) errors.push(`unknown hotspot entity ${parsed.data.entityId}`);
    if (!graphNodeById.has(parsed.data.subsystemId)) errors.push(`unknown hotspot subsystem ${parsed.data.subsystemId}`);
    for (const evidenceId of parsed.data.evidenceIds) if (!evidenceIds.has(evidenceId)) errors.push(`unknown hotspot evidence ${evidenceId}`);
  }
  return { valid: errors.length === 0, errors };
}

const catalogQuality = validateHotspotCatalog();
if (!catalogQuality.valid) throw new Error(`Invalid station hotspot catalog:\n${catalogQuality.errors.join('\n')}`);
const powerCatalogQuality = validatePowerLandmarkCatalog(powerLandmarkCatalog);
if (!powerCatalogQuality.valid) throw new Error(`Invalid EPS power landmark catalog:\n${powerCatalogQuality.errors.join('\n')}`);

export function resolveHotspotByEntity(entityId: string, catalog: readonly StationHotspot[] = stationHotspotCatalog): StationHotspot | null {
  return catalog.find((item) => item.entityId === entityId) ?? null;
}

export function resolveHotspot(hotspotId: string, catalog: readonly StationHotspot[] = stationHotspotCatalog): StationHotspot | null {
  return catalog.find((item) => item.id === hotspotId) ?? null;
}

export function filterHotspots(subsystemId?: string, catalog: readonly StationHotspot[] = stationHotspotCatalog): StationHotspot[] {
  if (subsystemId !== undefined && !STATION_SUBSYSTEM_IDS.includes(subsystemId as (typeof STATION_SUBSYSTEM_IDS)[number])) {
    throw new Error(`unsupported station subsystem filter: ${subsystemId}`);
  }
  return catalog.filter((item) => subsystemId === undefined || item.subsystemId === subsystemId);
}

export function filterPowerLandmarks(subsystemId?: string, catalog: readonly StationHotspot[] = powerLandmarkCatalog): StationHotspot[] {
  if (subsystemId !== undefined && !POWER_SUBSYSTEM_IDS.includes(subsystemId as (typeof POWER_SUBSYSTEM_IDS)[number])) {
    throw new Error(`unsupported EPS subsystem filter: ${subsystemId}`);
  }
  return catalog.filter((item) => subsystemId === undefined || item.subsystemId === subsystemId);
}

export function visibleHotspots(visibleSubsystemIds: readonly string[], catalog: readonly StationHotspot[] = stationHotspotCatalog): StationHotspot[] {
  const ids = new Set(visibleSubsystemIds);
  for (const id of ids) filterHotspots(id, catalog);
  return catalog.filter((item) => item.visibleByDefault && ids.has(item.subsystemId));
}

export function highlightedHotspots(entityIds: readonly string[], catalog: readonly StationHotspot[] = stationHotspotCatalog): StationHotspot[] {
  const ids = new Set(entityIds);
  return catalog.filter((item) => ids.has(item.entityId));
}

export function entityName(entityId: string): string {
  return graphNodeById.get(entityId)?.name ?? entityId;
}

export function entityType(entityId: string): z.infer<typeof EntityKind> | null {
  return graphNodeById.get(entityId)?.entityType ?? null;
}
