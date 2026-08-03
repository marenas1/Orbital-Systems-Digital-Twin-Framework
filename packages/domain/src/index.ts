import { z } from 'zod';

/** The confidence of a claim in the digital twin. */
export const EvidenceLevel = z.enum(['low', 'medium', 'high']);
export type EvidenceLevel = z.infer<typeof EvidenceLevel>;

export const EvidenceKind = z.enum([
  'document',
  'telemetry',
  'test-result',
  'operator-note',
  'simulation',
]);
export type EvidenceKind = z.infer<typeof EvidenceKind>;

/** Domain IDs are stable, URL-safe, and intentionally boring. */
export const DomainId = z
  .string()
  .min(1)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'must be a kebab-case domain ID');
export type DomainId = z.infer<typeof DomainId>;

/** A traceable source for a domain fact or graph relationship. */
export const EvidenceRecord = z.object({
  id: DomainId,
  title: z.string().min(1),
  kind: EvidenceKind,
  level: EvidenceLevel,
  source: z.string().min(1),
  uri: z.string().url().optional(),
  locator: z.string().optional(),
  excerpt: z.string().optional(),
  retrievedAt: z.string().datetime().optional(),
});
export type EvidenceRecord = z.infer<typeof EvidenceRecord>;

const EntityBase = {
  id: DomainId,
  name: z.string().min(1),
  description: z.string().optional(),
  evidence: z.array(EvidenceRecord).default([]),
};

export const System = z.object({
  ...EntityBase,
  kind: z.literal('System'),
});
export type System = z.infer<typeof System>;

export const Subsystem = z.object({
  ...EntityBase,
  kind: z.literal('Subsystem'),
  systemId: DomainId,
});
export type Subsystem = z.infer<typeof Subsystem>;

export const Component = z.object({
  ...EntityBase,
  kind: z.literal('Component'),
  subsystemId: DomainId,
  partNumber: z.string().optional(),
  criticality: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  lifecycleStatus: z
    .enum(['current', 'historic', 'proposed', 'assumed', 'simulated'])
    .default('current'),
});
export type Component = z.infer<typeof Component>;

export const Resource = z.object({
  ...EntityBase,
  kind: z.literal('Resource'),
  unit: z.string().min(1),
  resourceType: z.enum(['consumable', 'capacity', 'environmental']),
  quantity: z.number().nonnegative().optional(),
  quantityUnit: z.string().min(1).optional(),
});
export type Resource = z.infer<typeof Resource>;

export const Requirement = z.object({
  ...EntityBase,
  kind: z.literal('Requirement'),
  statement: z.string().min(1),
  verificationMethod: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).default('high'),
  status: z.enum(['proposed', 'active', 'verified', 'deferred']).default('active'),
  verificationStatus: z.enum(['unverified', 'planned', 'verified']).default('unverified'),
});
export type Requirement = z.infer<typeof Requirement>;

export const TelemetryChannel = z.object({
  ...EntityBase,
  kind: z.literal('TelemetryChannel'),
  metric: z.string().min(1),
  unit: z.string().min(1),
  nominalRange: z
    .object({ min: z.number(), max: z.number() })
    .refine((range) => range.min <= range.max, 'minimum must not exceed maximum'),
  cadenceSeconds: z.number().positive().optional(),
  isSimulated: z.boolean().default(false),
});
export type TelemetryChannel = z.infer<typeof TelemetryChannel>;

export const FailureScenario = z.object({
  ...EntityBase,
  kind: z.literal('FailureScenario'),
  trigger: z.string().min(1),
  effects: z.array(z.string().min(1)).min(1),
  mitigations: z.array(z.string().min(1)).default([]),
  severity: z.enum(['low', 'medium', 'high', 'critical']).default('high'),
  mitigationReferences: z.array(DomainId).default([]),
});
export type FailureScenario = z.infer<typeof FailureScenario>;

export const EntityKind = z.enum([
  'System',
  'Subsystem',
  'Component',
  'Resource',
  'Requirement',
  'TelemetryChannel',
  'FailureScenario',
]);
export type EntityKind = z.infer<typeof EntityKind>;

export const RelationshipType = z.enum([
  'CONTAINS',
  'CONNECTS_TO',
  'SUPPLIES',
  'MONITORS',
  'DEPENDS_ON',
  'HAS_REQUIREMENT',
  'HAS_TELEMETRY',
  'HAS_FAILURE_MODE',
]);
export type RelationshipType = z.infer<typeof RelationshipType>;

/** The stable node shape returned by the API and consumed by the graph UI. */
export const GraphNode = z.object({
  id: DomainId,
  label: z.string().min(1),
  name: z.string().min(1),
  entityType: EntityKind,
  evidence: z.array(EvidenceRecord).default([]),
  properties: z.record(z.unknown()).default({}),
});
export type GraphNode = z.infer<typeof GraphNode>;

export const GraphEdge = z.object({
  id: DomainId,
  source: DomainId,
  target: DomainId,
  relationship: RelationshipType,
  label: z.string().min(1),
  evidence: z.array(EvidenceRecord).default([]),
  properties: z.record(z.unknown()).default({}),
  direction: z.enum(['directed', 'undirected']).default('directed'),
  rationale: z.string().optional(),
  assumptions: z.array(z.string().min(1)).default([]),
});
export type GraphEdge = z.infer<typeof GraphEdge>;

export const GraphSnapshot = z.object({
  nodes: z.array(GraphNode),
  edges: z.array(GraphEdge),
});
export type GraphSnapshot = z.infer<typeof GraphSnapshot>;

export const NeighborhoodInput = z.object({
  componentId: DomainId,
  depth: z.number().int().min(1).max(3).default(1),
});
export type NeighborhoodInput = z.infer<typeof NeighborhoodInput>;
