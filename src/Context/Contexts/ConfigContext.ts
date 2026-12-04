import {createContext, useContext} from 'react';

import type {AppConfig, AppConfigPatch} from '#src/Libraries/AppConfig';

interface ConfigContextType {
  /** The device-wide settings. */
  appConfig: AppConfig;
  /**
   * Change settings by naming only the fields being changed. Nested groups merge one level deep:
   * `updateAppConfig({schedule: {hidePastLfgs: true}})`.
   */
  updateAppConfig: (patch: AppConfigPatch) => void;
}

export const ConfigContext = createContext(<ConfigContextType>{});

export const useConfig = () => useContext(ConfigContext);
