import React, {type PropsWithChildren, useCallback, useEffect, useMemo, useState} from 'react';

import {OobeContext} from '#src/Context/Contexts/OobeContext';
import {AppConstants} from '#src/Libraries/AppConstants';
import {createLogger} from '#src/Libraries/Logger';
import {SessionStorage} from '#src/Libraries/Storage/SessionStorage';
import type {OnboardingMode} from '#src/Types/RouteParams';

const logger = createLogger('OobeProvider.tsx');

/**
 * OOBE completion is device-level (APP_OOBE_COMPLETED_VERSION_V1): a second account on a device
 * that already onboarded does not re-run it. Withholds children until the stored version has been
 * read, like the config and session providers, so the root navigator never picks its initial
 * route from a placeholder.
 */
export const OobeProvider = ({children}: PropsWithChildren) => {
  const [completedVersion, setCompletedVersion] = useState<number>();
  const [resumeMode, setResumeMode] = useState<OnboardingMode | null>(null);

  useEffect(() => {
    SessionStorage.getOobeCompletedVersion()
      .then(setCompletedVersion)
      .catch(error => {
        logger.error('Failed to read OOBE version:', error);
        setCompletedVersion(0);
      });
  }, []);

  const oobeCompleted = (completedVersion ?? 0) >= AppConstants.oobeExpectedVersion;

  /**
   * Record OOBE as completed at the expected version (or any version, for the developer reset).
   */
  const setOobeCompletedVersion = useCallback(async (version: number) => {
    setCompletedVersion(version);
    await SessionStorage.setOobeCompletedVersion(version);
  }, []);

  const oobeFinish = useCallback(async () => {
    await setOobeCompletedVersion(AppConstants.oobeExpectedVersion);
    setResumeMode(null);
  }, [setOobeCompletedVersion]);

  const contextValue = useMemo(
    () => ({
      oobeCompleted,
      oobeCompletedVersion: completedVersion ?? 0,
      oobeFinish,
      setOobeCompletedVersion,
      resumeMode,
      setResumeMode,
    }),
    [oobeCompleted, completedVersion, oobeFinish, setOobeCompletedVersion, resumeMode],
  );

  if (completedVersion === undefined) {
    logger.debug('OOBE state is not ready.');
    return null;
  }

  return <OobeContext.Provider value={contextValue}>{children}</OobeContext.Provider>;
};
