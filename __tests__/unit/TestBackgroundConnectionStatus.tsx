import React from 'react';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';

import {useBackgroundConnectionStatus} from '#src/Hooks/Server/useBackgroundConnectionStatus';

const POLL_MS = 10_000;
const mockConfig = {appConfig: {fgsWorkerHealthTimer: POLL_MS}};
const mockGetStatus = jest.fn(async () => ({accountID: 'a', state: 'Open'}));
let mockNotifyChanged: () => void = () => {};

jest.mock('#src/Context/Contexts/ConfigContext', () => ({useConfig: () => mockConfig}));
jest.mock('#src/Context/Contexts/EnableUserNotificationContext', () => ({
  useEnableUserNotification: () => ({enableUserNotifications: true}),
}));
jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));
jest.mock('#src/Libraries/Notifications/Push/BackgroundStatus', () => ({
  getCurrentBackgroundStatus: () => mockGetStatus(),
}));
jest.mock('#specs/NativeTricordarrModule', () => ({
  __esModule: true,
  default: {
    onBackgroundStatusChanged: (listener: () => void) => {
      mockNotifyChanged = listener;
      return {remove: jest.fn()};
    },
  },
}));

let shownStatus: string | undefined;

const Probe = () => {
  shownStatus = useBackgroundConnectionStatus();
  return null;
};

describe('useBackgroundConnectionStatus', () => {
  let renderer: ReactTestRenderer;

  beforeEach(() => {
    jest.useFakeTimers();
    mockGetStatus.mockClear();
  });

  afterEach(() => {
    act(() => renderer.unmount());
    jest.useRealTimers();
  });

  it('keeps one polling loop when status changes arrive during a check', async () => {
    await act(async () => {
      renderer = create(<Probe />);
    });
    await act(async () => {
      mockNotifyChanged();
      mockNotifyChanged();
      mockNotifyChanged();
    });
    mockGetStatus.mockClear();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(POLL_MS);
    });
    expect(mockGetStatus).toHaveBeenCalledTimes(1);
  });

  it('ignores an older check that finishes after a newer one', async () => {
    let finishOlder: (status: {accountID: string; state: string}) => void = () => {};
    mockGetStatus.mockImplementationOnce(() => new Promise(resolve => (finishOlder = resolve)));
    await act(async () => {
      renderer = create(<Probe />);
    });
    await act(async () => {
      mockNotifyChanged();
    });
    expect(shownStatus).toBe('connected');
    await act(async () => {
      finishOlder({accountID: 'a', state: 'Closed'});
    });
    expect(shownStatus).toBe('connected');
  });
});
