import { EPS_SYSTEM_ID, seedNeo4j, seedSystemNeo4j } from './graph-store.js';

const reset = process.argv.includes('--reset');
const seedEps = process.argv.includes('--eps');
const resetAll = process.argv.includes('--reset-all');

if (resetAll) {
  // An explicit all-system reset is opt-in. Each system is reset in a scoped
  // operation so normal EPS maintenance cannot remove Atmosphere data.
  await seedNeo4j(undefined, true);
  await seedSystemNeo4j(EPS_SYSTEM_ID, undefined, true);
  console.log('Neo4j Atmosphere and EPS graphs reset and seeded.');
} else if (seedEps) {
  await seedSystemNeo4j(EPS_SYSTEM_ID, undefined, reset);
  console.log(reset ? 'Neo4j EPS graph reset and seeded (Atmosphere preserved).' : 'Neo4j EPS graph seeded.');
} else {
  await seedNeo4j(undefined, reset);
  console.log(reset ? 'Neo4j Atmosphere System graph reset and seeded (EPS preserved).' : 'Neo4j Atmosphere System graph seeded.');
}
