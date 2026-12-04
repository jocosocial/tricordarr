jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));
jest.mock('react-native-device-info', () => ({
  __esModule: true,
  default: {getVersion: () => '2027.0.0', getBuildNumber: () => '42'},
}));
jest.mock('#src/Libraries/Storage/QueryCacheStorage', () => ({
  getQueryCacheKey: (id: string) => `query-cache-${id}`,
  queryCacheStorage: {},
}));
jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));

import {defaultAppConfig, getDefaultCacheBuster} from '#src/Libraries/AppConfig';

describe('default cache buster', () => {
  it('names the app version and build', () => {
    expect(getDefaultCacheBuster()).toBe('2027.0.0+42');
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('does not change between launches of the same build', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-28T12:00:00Z'));
    const first = getDefaultCacheBuster();
    jest.setSystemTime(new Date('2026-11-29T12:00:00Z'));
    expect(getDefaultCacheBuster()).toBe(first);
  });

  it('is what a fresh device config starts with', () => {
    expect(defaultAppConfig.apiClientConfig.cacheBuster).toBe(getDefaultCacheBuster());
  });
});
