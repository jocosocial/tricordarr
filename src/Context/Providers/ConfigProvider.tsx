import React, {type PropsWithChildren, useCallback, useEffect, useMemo, useState, useSyncExternalStore} from 'react';

import {ConfigContext} from '#src/Context/Contexts/ConfigContext';
import {DeviceConfigStore} from '#src/Context/State/DeviceConfigStore';
import {type AppConfig, type AppConfigPatch, defaultAppConfig, getAppConfig} from '#src/Libraries/AppConfig';
import {createLogger} from '#src/Libraries/Logger';

import NativeTricordarrModule from '#specs/NativeTricordarrModule';

const logger = createLogger('ConfigProvider.tsx');

/**
 * Loads the device-wide settings (APP_CONFIG_V4) into a DeviceConfigStore and provides them as
 * `useConfig()`. Also tells the native modules the two values they read. Notification settings
 * are per account (useAccountNotifications) and server facts are per server (useServerProfile).
 */
export const ConfigProvider = ({children}: PropsWithChildren) => {
  const [store, setStore] = useState<DeviceConfigStore>();

  useEffect(() => {
    logger.debug('Loading device config...');
    void getAppConfig()
      .catch(error => {
        logger.error('Failed to load config, using defaults:', error);
        return defaultAppConfig;
      })
      .then(config => setStore(new DeviceConfigStore(config)));
  }, []);

  // This should eventually show the splash screen.
  // https://github.com/jocosocial/tricordarr/issues/390
  if (!store) {
    logger.debug('Config is not ready.');
    return null;
  }

  return <LoadedConfigProvider store={store}>{children}</LoadedConfigProvider>;
};

/**
 * Subscribes to a loaded store. Split from ConfigProvider so the store hook is not conditional.
 */
const LoadedConfigProvider = ({store, children}: PropsWithChildren<{store: DeviceConfigStore}>) => {
  const appConfig: AppConfig = useSyncExternalStore(store.subscribe.bind(store), store.getState.bind(store));

  const updateAppConfig = useCallback(
    (patch: AppConfigPatch) => {
      logger.info('Updating app config with', patch);
      store.update(patch);
    },
    [store],
  );

  const {enableDeveloperOptions, fgsWorkerHealthTimer} = appConfig;
  useEffect(() => {
    // A native bridge failure must not crash the provider tree; the native side just keeps its previous values.
    try {
      NativeTricordarrModule.setAppConfig(JSON.stringify({enableDeveloperOptions, fgsWorkerHealthTimer}));
    } catch (error) {
      logger.error('Failed to push app config to native module', error);
    }
  }, [enableDeveloperOptions, fgsWorkerHealthTimer]);

  const value = useMemo(() => ({appConfig, updateAppConfig}), [appConfig, updateAppConfig]);

  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>;
};
