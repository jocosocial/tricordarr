module.exports = {
  preset: '@react-native/jest-preset',
  // Pin TZ=UTC; see jest.global-setup.js.
  globalSetup: '<rootDir>/jest.global-setup.js',
  // The end-to-end flows' helper scripts are run by Maestro, not Jest.
  // Orca worktrees under .worktrees/ are full checkouts with their own node_modules; never run their tests here.
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/.worktrees/', '<rootDir>/__tests__/e2e/'],
  modulePathIgnorePatterns: ['<rootDir>/.worktrees/'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|nanoid|url-join)/)',
  ],
  moduleNameMapper: {
    // node-ical's real entry point pulls in an ESM-only `uuid` dependency this project's Jest
    // config doesn't transform. See tests/__mocks__/node-ical.js.
    '^node-ical$': '<rootDir>/tests/__mocks__/node-ical.js',
    // The real module needs its native side at import time. APIClient imports it for the client
    // identity headers, so anything that reaches the query code would fail to load without this.
    '^react-native-device-info$':
      '<rootDir>/node_modules/react-native-device-info/jest/react-native-device-info-mock.js',
    // The library's own Jest mock (jest.fn()s; getTimeZone returns Europe/Paris, so a test sets the zone it needs). It
    // is mapped by file because the package's `exports` entry (`react-native-localize/mock/jest`) is stripped by the
    // React Native Jest resolver.
    '^react-native-localize$': '<rootDir>/node_modules/react-native-localize/dist/commonjs/extras/mock/jest.js',
  },
};
