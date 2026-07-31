# Orbital Twin

An interactive, graph-backed digital twin platform that uses selected International Space Station systems as a public case study.

> **Project positioning:** Orbital Twin is not a CAD-accurate ISS simulator. It is a systems engineering platform that combines a lightweight 3D navigation layer with a Neo4j-backed engineering graph, requirements traceability, simulated telemetry, dependency analysis, and AI-assisted reasoning.

---

## 1. Product Vision

Orbital Twin lets users explore a complex engineered system at multiple levels:

1. **Spatial view** — a simplified 3D model shows where a subsystem exists on the station.
2. **System view** — a graph shows how components, resources, requirements, and dependencies connect.
3. **Operational view** — simulated telemetry and failure scenarios show current state.
4. **Evidence view** — every important fact or relationship can be traced to a source.
5. **AI view** — a grounded assistant explains system behavior using graph and telemetry context.

The ISS is the first case study, but the platform should eventually support other systems such as CubeSats, spacecraft, rovers, infrastructure networks, or industrial systems.

---

## 2. Core User Experience

### Landing experience

The user opens the application and sees:

- A rotating or slowly orbiting 3D ISS model
- High-level mission health
- Available subsystem overlays
- A list of active alerts or simulated anomalies
- A button to open the engineering graph

### Exploration flow

Example:

1. User hovers over the life-support region.
2. Relevant station areas are highlighted.
3. User clicks **Environmental Control and Life Support System**.
4. The application shows subsystem status and summary telemetry.
5. User opens the graph view.
6. React Flow displays the selected subsystem and its dependencies.
7. User selects the Oxygen Generation Assembly.
8. The side panel displays:
   - Purpose
   - Current simulated status
   - Incoming and outgoing relationships
   - Requirements
   - Telemetry
   - Evidence and sources
9. User runs **Impact Analysis**.
10. Neo4j returns downstream components and mission effects.
11. User asks the AI assistant: “What happens if this component fails?”
12. The assistant answers using graph traversal results, telemetry, requirements, and cited evidence.

---

## 3. MVP Scope

### Initial system

Model one focused ISS domain:

**Environmental Control and Life Support System — ECLSS**

Start with three connected areas:

- Water Recovery
- Air Revitalization
- Oxygen Generation

### Suggested MVP components

#### Water Recovery

- Water Recovery System
- Urine Processor Assembly
- Water Processor Assembly
- Storage Tank
- Filtration Bed
- Catalytic Oxidizer
- Conductivity Sensor

#### Air Revitalization

- Air Revitalization System
- Carbon Dioxide Removal Assembly
- Trace Contaminant Control System
- Molecular Sieve Bed
- Cabin Air Volume

#### Oxygen Generation

- Oxygen Generation System
- Oxygen Generation Assembly
- Electrolysis Cell Stack
- Oxygen Outlet
- Hydrogen Outlet
- Carbon Dioxide Reduction Assembly
- Sabatier Reactor

### Initial graph size target

- 25–50 component nodes
- 60–150 relationships
- 10–20 requirements
- 15–30 telemetry channels
- 5–10 documented failure scenarios

This is enough to demonstrate graph traversal without turning the project into an aerospace research effort.

---

## 4. Non-Goals for Version 1

Orbital Twin V1 will not attempt to provide:

- CAD-level geometry
- Real ISS command capability
- Live operational ISS telemetry
- Flight dynamics simulation
- Complete modeling of every ISS module
- Certified aerospace engineering analysis
- Autonomous safety-critical decisions

All telemetry and failure scenarios must be visibly labeled as simulated unless backed by a real public dataset.

---

## 5. Accuracy and Trust Model

Every important fact should have an evidence classification.

### Evidence levels

#### Documented

Directly supported by an official or high-quality technical source.

Examples:

- A component exists
- A component belongs to a subsystem
- A documented process flow
- A published capability or function

#### Simplified

A useful abstraction based on documented behavior, but intermediate hardware, procedures, or edge cases are intentionally omitted.

Example:

```text
Water Recovery System DEPENDS_ON Power Supply
```

The relationship is reasonable, but the real system may include several distribution units, controllers, and redundant paths.

#### Inferred

A relationship derived from multiple sources or engineering reasoning rather than directly stated in one source.

#### Simulated

Invented for application behavior, demonstrations, or failure scenarios.

Examples:

- Current tank level
- Pump temperature
- Alarm state
- Component health score

### Source priority

Use sources in this order:

1. NASA official pages
2. NASA Technical Reports Server
3. ISS reference guides
4. ESA, JAXA, or CSA documentation
5. Peer-reviewed technical papers
6. Reputable secondary sources for explanation only

### Suggested provenance fields

```ts
export type EvidenceLevel =
  | "documented"
  | "simplified"
  | "inferred"
  | "simulated";

export interface EvidenceRecord {
  id: string;
  sourceTitle: string;
  sourceOrganization: string;
  sourceUrl: string;
  publicationDate?: string;
  pageNumber?: number;
  quoteOrSummary?: string;
  evidenceLevel: EvidenceLevel;
  notes?: string;
  lastVerifiedAt: string;
}
```

---

## 6. Recommended Technology Stack

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- React Flow
- React Three Fiber
- Drei
- Apollo Client or urql

### Backend

- Node.js
- TypeScript
- GraphQL
- Apollo Server or GraphQL Yoga
- Neo4j JavaScript Driver
- Zod for runtime validation

### AI layer

Choose one:

- OpenAI API with structured outputs and tool calling
- Pydantic AI service in Python
- A lightweight TypeScript agent layer

For the first implementation, keeping the main backend in TypeScript reduces architectural overhead. A separate Python service can be added later if document extraction becomes substantial.

### Infrastructure

- Docker Compose for local development
- Neo4j Community Edition locally
- GitHub Actions for linting and tests
- Vercel for frontend deployment
- Railway, Render, Fly.io, or AWS for backend deployment
- Neo4j Aura for hosted graph storage

---

## 7. High-Level Architecture

```text
NASA / ESA / Technical Sources
               |
               v
     Manual or AI-assisted ingestion
               |
               v
       Validation and provenance
               |
               v
             Neo4j
               |
      ---------------------
      |         |         |
      v         v         v
   GraphQL   Analysis   AI tools
      |       service      |
      ---------------------
               |
               v
          Next.js UI
      -----------------
      |       |       |
      v       v       v
   3D View  Graph   Evidence
```

### Main architectural principle

The 3D model is a navigation layer. Neo4j is the source of truth for engineering relationships.

---

## 8. Domain Model

### Suggested Neo4j node labels

```text
System
Subsystem
Component
Resource
TelemetryChannel
Requirement
FailureMode
Alert
Procedure
Document
Source
Location
MissionEffect
```

### Suggested relationship types

```text
CONTAINS
PART_OF
LOCATED_IN
DEPENDS_ON
SUPPLIES
CONSUMES
PRODUCES
FLOWS_TO
MONITORS
CONTROLLED_BY
BACKUP_FOR
SATISFIES
VERIFIED_BY
VIOLATES
HAS_TELEMETRY
HAS_FAILURE_MODE
CAUSES
IMPACTS
DOCUMENTED_BY
SUPPORTED_BY
```

### Example graph

```text
(Water Processor Assembly)
    -[:PRODUCES]->(Potable Water)

(Potable Water)
    -[:FLOWS_TO]->(Oxygen Generation Assembly)

(Oxygen Generation Assembly)
    -[:CONSUMES]->(Potable Water)

(Oxygen Generation Assembly)
    -[:PRODUCES]->(Oxygen)

(Oxygen Generation Assembly)
    -[:PRODUCES]->(Hydrogen)

(Hydrogen)
    -[:FLOWS_TO]->(Sabatier Reactor)

(Sabatier Reactor)
    -[:CONSUMES]->(Carbon Dioxide)

(Sabatier Reactor)
    -[:PRODUCES]->(Water)
```

---

## 9. Suggested TypeScript Domain Types

```ts
export type ComponentStatus =
  | "nominal"
  | "degraded"
  | "warning"
  | "failed"
  | "offline";

export interface SystemComponent {
  id: string;
  name: string;
  description: string;
  componentType: string;
  subsystemId: string;
  locationId?: string;
  status: ComponentStatus;
  criticality: "low" | "medium" | "high" | "mission-critical";
  evidenceLevel: EvidenceLevel;
  sourceIds: string[];
  modelTargetId?: string;
}

export interface TelemetryChannel {
  id: string;
  componentId: string;
  name: string;
  unit: string;
  currentValue: number;
  minNormal?: number;
  maxNormal?: number;
  simulated: boolean;
  updatedAt: string;
}

export interface Requirement {
  id: string;
  title: string;
  statement: string;
  status: "satisfied" | "at-risk" | "violated" | "unknown";
  verificationMethod?: string;
  sourceIds: string[];
}
```

---

## 10. 3D Model Integration

### Purpose

The 3D model helps the user understand physical context. It does not need to represent internal component geometry.

### Recommended behavior

- Load the public ISS glTF model
- Allow orbit, zoom, and reset-camera controls
- Define invisible or semi-transparent hotspot volumes
- Associate hotspots with graph entities using `modelTargetId`
- Highlight a station region when the user selects a subsystem
- Fade unrelated geometry when focusing on one subsystem
- Open the graph or detail panel after a hotspot is clicked

### Example mapping

```ts
export interface ModelHotspot {
  id: string;
  modelTargetId: string;
  graphEntityId: string;
  label: string;
  position: [number, number, number];
  scale: [number, number, number];
}
```

The hotspot locations can be manually curated. They do not need to be extracted from the model.

---

## 11. GraphQL API Draft

### Core queries

```graphql
type Query {
  systemOverview(systemId: ID!): SystemOverview!
  subsystem(id: ID!): Subsystem
  component(id: ID!): Component
  componentGraph(componentId: ID!, depth: Int = 2): GraphResult!
  subsystemGraph(subsystemId: ID!, depth: Int = 3): GraphResult!
  impactAnalysis(componentId: ID!): ImpactAnalysisResult!
  requirementsForComponent(componentId: ID!): [Requirement!]!
  evidenceForEntity(entityId: ID!): [Evidence!]!
  activeAlerts(systemId: ID!): [Alert!]!
}
```

### Core mutations

```graphql
type Mutation {
  activateFailureScenario(scenarioId: ID!): ScenarioResult!
  resetSimulation(systemId: ID!): SimulationState!
  updateTelemetry(input: TelemetryUpdateInput!): TelemetryChannel!
  acknowledgeAlert(alertId: ID!): Alert!
}
```

### AI query

```graphql
type Mutation {
  askSystemAssistant(input: AssistantInput!): AssistantResponse!
}
```

The backend should gather context before calling the model. The model should not have direct, unrestricted access to the database.

---

## 12. Important Cypher Queries

### Load a local neighborhood

```cypher
MATCH path = (start {id: $componentId})-[*1..$depth]-(related)
RETURN path
LIMIT 300
```

This should later be restricted to approved relationship types to prevent noisy graph expansion.

### Downstream impact analysis

```cypher
MATCH path = (failed:Component {id: $componentId})
  -[:SUPPLIES|FLOWS_TO|DEPENDS_ON|CONTROLLED_BY*1..6]->
  (affected)
RETURN path, affected
```

### Requirements affected by a component

```cypher
MATCH (component:Component {id: $componentId})
  <-[:SATISFIED_BY|VERIFIED_BY]-(requirement:Requirement)
RETURN requirement
```

### Evidence for a relationship

Neo4j relationships can contain source IDs:

```cypher
MATCH (a {id: $fromId})-[r]->(b {id: $toId})
UNWIND r.sourceIds AS sourceId
MATCH (source:Source {id: sourceId})
RETURN type(r), r, source
```

---

## 13. Simulated Telemetry Engine

### V1 approach

Use deterministic simulation rather than real-time aerospace physics.

Each channel can use:

- Baseline value
- Small random noise
- Normal operating range
- Scenario overrides
- Dependency-based degradation

Example:

```ts
export interface TelemetryDefinition {
  id: string;
  componentId: string;
  baseline: number;
  noiseAmplitude: number;
  minNormal: number;
  maxNormal: number;
  unit: string;
}
```

### Scenario example

**Oxygen Generation Assembly degradation**

Effects:

- Oxygen production decreases
- Cabin oxygen trend begins falling slowly
- Hydrogen output decreases
- Requirement status changes to at-risk
- Alert is generated
- Dependent nodes become highlighted

Simulation values must be visibly marked as simulated.

---

## 14. Failure Scenario Model

```ts
export interface FailureScenario {
  id: string;
  name: string;
  description: string;
  initialComponentId: string;
  directEffects: ScenarioEffect[];
  expectedImpactedEntityIds: string[];
  evidenceLevel: EvidenceLevel;
}

export interface ScenarioEffect {
  targetId: string;
  field: string;
  operation: "set" | "increase" | "decrease";
  value: number | string;
}
```

Suggested starter scenarios:

1. Oxygen Generation Assembly degraded
2. Water Processor offline
3. Carbon Dioxide Removal Assembly degraded
4. Storage tank low
5. Molecular sieve bed unavailable

---

## 15. AI Assistant Design

### Assistant responsibilities

The assistant should answer questions such as:

- What does this component do?
- What systems depend on it?
- What happens if it fails?
- Which requirements are at risk?
- Why is the subsystem currently degraded?
- Which sources support this relationship?

### Grounding flow

```text
User question
     |
     v
Intent classification
     |
     v
Approved graph queries
     |
     v
Telemetry and requirement lookup
     |
     v
Evidence retrieval
     |
     v
Structured context object
     |
     v
LLM response with citations
```

### Example context object

```ts
export interface AssistantContext {
  selectedEntity?: SystemComponent;
  dependencies: SystemComponent[];
  impactedComponents: SystemComponent[];
  telemetry: TelemetryChannel[];
  requirements: Requirement[];
  evidence: EvidenceRecord[];
  activeScenario?: FailureScenario;
}
```

### Guardrails

- Do not let the model invent graph facts
- Distinguish documented facts from simulated behavior
- Include source links where possible
- State when information is unknown
- Keep database access behind predefined tools or query functions

---

## 16. UI Pages and Components

### `/`

System overview

- 3D ISS viewer
- Subsystem selector
- Health summary
- Active alerts
- Quick access to graph view

### `/systems/[systemId]`

- System summary
- Available subsystems
- Overall graph metrics
- Evidence coverage

### `/subsystems/[subsystemId]`

- Subsystem overview
- React Flow graph
- Telemetry summary
- Requirements status
- Scenario controls

### `/components/[componentId]`

- Component details
- Dependencies
- Telemetry
- Requirements
- Failure modes
- Evidence

### `/graph`

- Full graph explorer
- Relationship filtering
- Search
- Depth controls
- Impact analysis mode

### `/sources`

- Source library
- Evidence coverage
- Last verified dates
- Entities supported by each source

---

## 17. Suggested Frontend Component Structure

```text
components/
  three/
    IssViewer.tsx
    ModelHotspot.tsx
    SubsystemHighlight.tsx
    CameraController.tsx

  graph/
    SystemGraph.tsx
    ComponentNode.tsx
    RequirementNode.tsx
    ResourceNode.tsx
    GraphControls.tsx
    ImpactPathOverlay.tsx

  telemetry/
    TelemetryPanel.tsx
    TelemetryMetric.tsx
    TelemetrySparkline.tsx
    AlertBanner.tsx

  details/
    EntityDetailsPanel.tsx
    DependencyList.tsx
    RequirementList.tsx
    EvidenceTab.tsx

  assistant/
    AssistantPanel.tsx
    AssistantMessage.tsx
    SuggestedQuestions.tsx
```

---

## 18. Suggested Repository Structure

```text
orbital-twin/
  apps/
    web/
      app/
      components/
      lib/
      public/

    api/
      src/
        graphql/
        neo4j/
        services/
        simulation/
        assistant/
        validation/

  packages/
    domain/
      src/
        types/
        schemas/
        constants/

    graph-data/
      sources/
      seed/
      migrations/

    config/

  infrastructure/
    docker/
    compose.yaml

  docs/
    architecture.md
    graph-model.md
    data-sources.md
    simulation.md
    decisions/

  .github/
    workflows/

  README.md
  package.json
  pnpm-workspace.yaml
```

A monorepo with `pnpm` is a good fit, but separate repositories are acceptable if you prefer simpler deployment.

---

## 19. Data Ingestion Strategy

### V1

Use curated source files and manually validated seed data.

Recommended format:

```json
{
  "components": [],
  "relationships": [],
  "requirements": [],
  "sources": [],
  "telemetryDefinitions": [],
  "failureScenarios": []
}
```

Manual curation is better for the first release because accuracy matters more than automating ingestion.

### V2

Add an AI-assisted document pipeline:

```text
Technical PDF
     |
     v
Text extraction
     |
     v
Candidate entity and relationship extraction
     |
     v
Zod or Pydantic validation
     |
     v
Human review queue
     |
     v
Neo4j import
```

Never insert AI-extracted claims directly into the authoritative graph without validation.

---

## 20. Development Milestones

### Milestone 1 — Foundation

- Create monorepo
- Start Next.js application
- Start GraphQL API
- Run Neo4j through Docker Compose
- Connect API to Neo4j
- Add shared domain types
- Add linting, formatting, and tests

**Definition of done:** The frontend can query a health endpoint and retrieve one graph entity from Neo4j.

### Milestone 2 — Initial ECLSS graph

- Define graph schema
- Curate initial components
- Add sources and evidence records
- Write seed script
- Build subsystem and component queries

**Definition of done:** Neo4j contains a source-backed ECLSS graph with at least 25 components.

### Milestone 3 — React Flow explorer

- Build custom nodes
- Render graph query results
- Add entity selection
- Add relationship filters
- Add depth controls
- Add side detail panel

**Definition of done:** Users can explore the ECLSS graph and inspect evidence.

### Milestone 4 — 3D navigation layer

- Load ISS glTF model
- Add camera controls
- Add ECLSS hotspot
- Connect hotspot selection to subsystem view
- Add highlight and fade behavior

**Definition of done:** Clicking the ECLSS region opens the matching graph-backed subsystem.

### Milestone 5 — Telemetry and scenarios

- Create simulation engine
- Add telemetry panels
- Add alert generation
- Add failure scenarios
- Update component and requirement states

**Definition of done:** A user can activate a scenario and see graph and telemetry changes.

### Milestone 6 — Impact analysis

- Add Cypher traversal service
- Visualize affected paths
- Rank impact by criticality and depth
- Display affected requirements

**Definition of done:** Selecting a failed component highlights downstream impacts.

### Milestone 7 — Grounded AI assistant

- Create approved graph tools
- Gather structured context
- Add assistant UI
- Include evidence in responses
- Clearly distinguish simulated results

**Definition of done:** The assistant can explain one failure scenario using graph and evidence context.

### Milestone 8 — Portfolio polish

- Add project walkthrough
- Add architecture diagram
- Improve responsive design
- Add loading and error states
- Add screenshots and short demo video
- Document tradeoffs and future improvements

---

## 21. Testing Strategy

### Unit tests

- Domain validation
- Telemetry calculations
- Scenario effect application
- Graph result transformations
- Evidence classification

### Integration tests

- GraphQL to Neo4j queries
- Seed data loading
- Impact analysis results
- Requirement status updates

### End-to-end tests

- Open subsystem from 3D view
- Select component in graph
- Activate failure scenario
- View impacted requirements
- Ask assistant about failure

### Data quality tests

- Every documented entity has at least one source
- Every relationship has an evidence level
- Every simulated telemetry channel is marked simulated
- No duplicate component IDs
- No dangling relationship endpoints

---

## 22. Security and Reliability Considerations

- Validate all GraphQL inputs
- Parameterize every Cypher query
- Never accept raw Cypher from users or the LLM
- Rate-limit AI requests
- Restrict assistant tools to approved operations
- Add request timeouts
- Limit graph traversal depth and result count
- Keep API keys server-side
- Sanitize rendered source summaries
- Log scenario and assistant operations

---

## 23. Portfolio Story

### One-line description

> Orbital Twin is an interactive systems engineering platform that combines a 3D ISS interface with a Neo4j knowledge graph, simulated telemetry, requirements traceability, failure propagation, and grounded AI analysis.

### Problem statement

Complex engineered systems are difficult to understand from static documents and disconnected diagrams. Orbital Twin turns public technical information into an explorable graph that connects physical context, dependencies, requirements, evidence, and operational state.

### What the project demonstrates

- Full-stack TypeScript development
- Graph database modeling
- Cypher traversals
- GraphQL API design
- React Flow visualization
- Three.js and React Three Fiber integration
- Requirements traceability
- Simulation state management
- AI tool calling and grounded responses
- Source provenance and data validation
- System architecture and incremental delivery

### Interview framing

Do not frame the project as a replica of proprietary work.

Instead say:

> In my previous role, I learned how useful graph-backed engineering tools can be for navigating complex systems. I built Orbital Twin independently to demonstrate those broader architectural skills using public ISS documentation and an original implementation.

---

## 24. README Disclaimer

> Orbital Twin is an independent educational and portfolio project. It is not affiliated with, reviewed by, or endorsed by NASA or any International Space Station partner. The system model is based on publicly available documentation and intentionally simplifies real ISS architecture. Telemetry, component states, alerts, and failure scenarios are simulated unless explicitly identified otherwise.

---

## 25. Initial Codex Task List

Use these as the first implementation prompts.

### Task 1

Create a `pnpm` monorepo with:

- `apps/web` using Next.js, TypeScript, and Tailwind
- `apps/api` using Node.js, TypeScript, and GraphQL Yoga
- `packages/domain` for shared Zod schemas and TypeScript types
- `packages/graph-data` for Neo4j seed data
- Docker Compose with Neo4j Community Edition

Add lint, format, typecheck, and test scripts at the repository root.

### Task 2

Define Zod schemas and TypeScript types for:

- System
- Subsystem
- Component
- Resource
- Requirement
- TelemetryChannel
- FailureScenario
- EvidenceRecord
- GraphNode
- GraphEdge

Use string IDs and include evidence level and source references on graph entities.

### Task 3

Implement a Neo4j client module that:

- Uses environment variables
- Provides a connection health check
- Runs parameterized read and write transactions
- Closes cleanly on process shutdown
- Never accepts raw user-generated Cypher

### Task 4

Create an initial ECLSS seed dataset containing:

- Water Recovery
- Air Revitalization
- Oxygen Generation
- At least 25 component and resource nodes
- At least 60 relationships
- Evidence metadata on every component and relationship
- Simulated telemetry definitions
- Three starter failure scenarios

Keep scientific claims conservative and mark unsourced values as simulated.

### Task 5

Build GraphQL queries for:

- Subsystem details
- Component details
- Subsystem graph
- Component neighborhood
- Component evidence
- Impact analysis
- Active alerts

Add GraphQL input validation and traversal limits.

### Task 6

Build a React Flow subsystem explorer with:

- Custom component, resource, and requirement nodes
- Relationship labels
- Entity selection
- Side panel details
- Depth control
- Relationship filters
- Fit-view behavior
- Loading and error states

### Task 7

Add an ISS glTF viewer using React Three Fiber. Create manually positioned ECLSS hotspots. Clicking a hotspot should route to the ECLSS subsystem and preselect the matching graph entity.

### Task 8

Implement an in-memory simulation engine that updates telemetry values, supports scenario overrides, generates alerts, and changes requirement status. Clearly label all generated values as simulated.

### Task 9

Implement impact analysis using predefined Cypher traversals. Return affected components, path depth, criticality, affected requirements, and graph paths for React Flow highlighting.

### Task 10

Add a grounded AI assistant that can call only approved backend tools. It should answer questions using selected component data, graph dependencies, telemetry, requirements, active scenarios, and evidence. It must distinguish documented facts from simulated effects.

---

## 26. Recommended First Sprint

Build only this vertical slice:

1. Load Neo4j locally
2. Seed ten ECLSS nodes
3. Query them through GraphQL
4. Render them in React Flow
5. Select a node and show its evidence
6. Load the ISS glTF model
7. Add one ECLSS hotspot that opens the graph

Do not start with AI, automated ingestion, or a large dataset. Prove the complete navigation path first:

```text
3D station → subsystem hotspot → GraphQL → Neo4j → React Flow → component evidence
```

Once that works, expand the graph and add simulation.

---

## 27. Future Extensions

- Multiple ISS subsystems
- Power and thermal graphs
- Timeline and maintenance events
- Real public orbital-position data
- Document upload and reviewed graph extraction
- Multi-spacecraft support
- CubeSat template builder
- User-authored system models
- Collaborative annotations
- Graph version history
- Scenario comparison
- Requirement coverage dashboard
- Natural-language graph query builder
- Public API or embeddable viewer

---

## 28. Final Product Principle

The visual model attracts attention.

The engineering graph proves technical depth.

The evidence model builds trust.

The simulation creates interaction.

The AI assistant explains the system.

Together, these make Orbital Twin a portfolio project that demonstrates how complex engineering information can be transformed into a useful, traceable, and explorable software platform.
