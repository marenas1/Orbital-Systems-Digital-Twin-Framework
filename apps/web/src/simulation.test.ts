import { strict as assert } from 'node:assert';
import { formatSimulationTime, formatSimulationValue } from './simulation-format';

assert.equal(formatSimulationTime(0), '0h 0m 0s');
assert.equal(formatSimulationTime(3661), '1h 1m 1s');
assert.equal(formatSimulationValue({ value: 150, unit: 'mmHg' }), '150.00 mmHg');
