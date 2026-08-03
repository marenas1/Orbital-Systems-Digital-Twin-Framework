import { seedNeo4j } from './graph-store.js';

const reset = process.argv.includes('--reset');
await seedNeo4j(undefined, reset);
console.log(reset ? 'Neo4j Atmosphere System graph reset and seeded.' : 'Neo4j Atmosphere System graph seeded.');
