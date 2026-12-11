module.exports = {
  testEnvironment: "node",
  testMatch: ["**/tests/**/*.test.cjs"],
  testTimeout: 30000,
  collectCoverageFrom: ["dist/**/*.js"],
  coverageReporters: ["text", "json-summary", "lcov"],
};
