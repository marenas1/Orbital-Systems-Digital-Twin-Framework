import { strict as assert } from 'node:assert';
import { createYoga } from 'graphql-yoga';
import { FixtureGraphStore } from './graph-store.js';
import { createApiSchema } from './graphql.js';

const yoga = createYoga({ schema: createApiSchema(new FixtureGraphStore()) });

const health = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: '{ health }' }),
});
assert.deepEqual((await health.json()) as unknown, { data: { health: 'ok' } });

const neighborhood = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    query: `query ($id: ID!, $depth: Int!) {
      componentNeighborhood(componentId: $id, depth: $depth) { nodes { id } edges { id relationship } }
    }`,
    variables: { id: 'component-oxygen-generation-assembly', depth: 1 },
  }),
});
const neighborhoodPayload = (await neighborhood.json()) as { data?: { componentNeighborhood: { nodes: { id: string }[] } } };
assert.ok(neighborhoodPayload.data?.componentNeighborhood.nodes.some((node) => node.id === 'component-oxygen-generation-assembly'));

const invalidDepth = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    query: '{ componentNeighborhood(componentId: "component-oxygen-generation-assembly", depth: 4) { nodes { id } } }',
  }),
});
assert.ok(((await invalidDepth.json()) as { errors?: unknown[] }).errors?.length);

const missingSubsystem = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: '{ subsystem(id: "missing") { nodes { id } } }' }),
});
assert.deepEqual((await missingSubsystem.json()) as unknown, { data: { subsystem: null } });
