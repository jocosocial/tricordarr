'use strict';

const ReactNativeEnv = require('@react-native/jest-preset/jest/react-native-env.js');

/**
 * The React Native Jest environment plus `globalThis.__setDeviceZone(zone)`, for tests that need the device (process)
 * time zone to be something other than the UTC that jest.global-setup.js pins.
 *
 * A test's own `process.env` is a copy, so assigning `process.env.TZ` inside a test changes nothing. This environment
 * runs outside the test sandbox, where `process` is the real one, and Node re-reads TZ when it is assigned. The zone is
 * put back when the test file finishes.
 *
 * Opt in per file with a docblock: `@jest-environment <rootDir>/tests/environments/DeviceZoneEnvironment.js`.
 */
module.exports = class DeviceZoneEnvironment extends ReactNativeEnv {
  constructor(config, context) {
    super(config, context);
    this.originalZone = process.env.TZ;
    this.global.__setDeviceZone = zone => {
      process.env.TZ = zone;
    };
  }

  async teardown() {
    if (this.originalZone === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = this.originalZone;
    }
    await super.teardown();
  }
};
