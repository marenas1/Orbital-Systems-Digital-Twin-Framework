import { createYoga } from 'graphql-yoga';
import { createServer } from 'node:http';
import { createApiSchema } from './graphql.js';
import { createResilientGraphStore } from './graph-store.js';

const store = await createResilientGraphStore();
const yoga = createYoga({ schema: createApiSchema(store), graphqlEndpoint: '/graphql' });
const server = createServer(yoga);
const port = Number(process.env.PORT ?? 4000);

server.listen(port, () => {
  console.log(`API listening on http://localhost:${port}/graphql`);
});

async function shutdown(signal: string) {
  console.log(`${signal} received; closing API and graph store.`);
  await store.close();
  server.close(() => process.exit(0));
}

process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));

