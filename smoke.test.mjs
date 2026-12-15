// Node.js unit test for Vice Drift 86 M1
import { WORLD } from './world.js';

// Test that world constants are properly exported
console.log('Testing world constants export...');
if (!WORLD) {
    throw new Error('WORLD constants not exported properly');
}

// Test world boundaries
console.log('Testing world boundaries...');
if (!WORLD.urbanGround || !WORLD.urbanGround.x) {
    throw new Error('Urban ground boundaries not defined');
}

if (!WORLD.wetAsphaltRoads || !WORLD.wetAsphaltRoads.x) {
    throw new Error('Road boundaries not defined');
}

if (!WORLD.sandyBeach || !WORLD.sandyBeach.x) {
    throw new Error('Beach boundaries not defined');
}

if (!WORLD.shimmeringOcean || !WORLD.shimmeringOcean.x) {
    throw new Error('Ocean boundaries not defined');
}

// Test that all required boundaries are present
const expectedBoundaries = [
    'urbanGround',
    'wetAsphaltRoads',
    'sandyBeach', 
    'shimmeringOcean',
    'oceanDrive'
];

for (const boundary of expectedBoundaries) {
    if (!WORLD[boundary]) {
        throw new Error(`Missing world boundary: ${boundary}`);
    }
}

console.log('All smoke tests passed!');
