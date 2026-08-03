import { createSchema } from 'graphql-yoga';
import { GraphSnapshot, NeighborhoodInput } from '@orbital/domain';
import type { GraphStore } from './graph-store.js';

export const typeDefs = /* GraphQL */ `
  type EvidenceRecord {
    id: ID!
    title: String!
    kind: String!
    level: String!
    source: String!
    uri: String
    locator: String
    excerpt: String
    retrievedAt: String
  }
  type GraphNode {
    id: ID!
    label: String!
    name: String!
    entityType: String!
    evidence: [EvidenceRecord!]!
    properties: JSON!
  }
  type GraphEdge {
    id: ID!
    source: ID!
    target: ID!
    relationship: String!
    label: String!
    evidence: [EvidenceRecord!]!
    properties: JSON!
    direction: String!
    rationale: String
    assumptions: [String!]!
  }
  type GraphSnapshot {
    nodes: [GraphNode!]!
    edges: [GraphEdge!]!
  }
  scalar JSON
  type Query {
    health: String!
    subsystem(id: ID!): GraphSnapshot
    componentNeighborhood(componentId: ID!, depth: Int = 1): GraphSnapshot!
  }
`;

export function createApiSchema(store: GraphStore) {
  return createSchema({
    typeDefs,
    resolvers: {
      JSON: {
        serialize: (value: unknown) => value,
        parseValue: (value: unknown) => value,
        parseLiteral: () => null,
      },
      Query: {
        health: () => 'ok',
        subsystem: async (_parent: unknown, args: { id: string }) => {
          if (!args.id || args.id.length > 200) throw new Error('id is invalid');
          const snapshot = await store.getSubsystem(args.id);
          return snapshot ? GraphSnapshot.parse(snapshot) : null;
        },
        componentNeighborhood: async (
          _parent: unknown,
          args: { componentId: string; depth?: number | null },
        ) => {
          const input = NeighborhoodInput.parse({
            componentId: args.componentId,
            depth: args.depth ?? 1,
          });
          return GraphSnapshot.parse(await store.getNeighborhood(input.componentId, input.depth));
        },
      },
    },
  });
}
