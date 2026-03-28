/**
 * @fileoverview Jest configuration for integration tests.
 */

module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/*.test.js'],
  verbose: true,
  testTimeout: 15000,
  reporters: [
    'default',
    [
      'jest-junit',
      {
        outputDirectory: '../../test-results',
        outputName: 'integration-results.xml',
      },
    ],
  ],
};
