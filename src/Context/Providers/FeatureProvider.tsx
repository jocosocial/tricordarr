import React, {type PropsWithChildren, useEffect, useState} from 'react';

import {FeatureContext} from '#src/Context/Contexts/FeatureContext';
import {useOobe} from '#src/Context/Contexts/OobeContext';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {SwiftarrClientApp, type SwiftarrFeature} from '#src/Enums/AppFeatures';
import {getApplicableDisabledFeatures, isFeatureDisabledForApp} from '#src/Libraries/Network/ServerAccess';
import {useSignedOutNotificationDataQuery, useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';
import type {DisabledFeature} from '#src/Structs/ControllerStructs';

/** Which features the server has turned off for this app and user. */
export const FeatureProvider = ({children}: PropsWithChildren) => {
  const {oobeCompleted} = useOobe();
  const {preRegistrationMode} = usePreRegistration();
  const {isLoggedIn, currentAccount} = useSession();
  const [disabledFeatures, setDisabledFeatures] = useState<SwiftarrFeature[]>([]);
  const [allDisabledFeatures, setAllDisabledFeatures] = useState<DisabledFeature[]>([]);
  const enabled = oobeCompleted && !preRegistrationMode;
  const {data: userData} = useUserNotificationDataQuery({enabled});
  const {data: signedOutData} = useSignedOutNotificationDataQuery(enabled);
  const userNotificationData = isLoggedIn ? userData : signedOutData;
  const username = isLoggedIn ? currentAccount?.username : undefined;

  useEffect(() => {
    if (userNotificationData) {
      const applicable = getApplicableDisabledFeatures(userNotificationData.disabledFeatures, username);
      // Store all disabled features for app-specific checks
      setAllDisabledFeatures(applicable);

      // Store filtered features for default behavior (tricordarr or all)
      const ourFeatures = applicable
        .filter(disabledFeature => {
          if (
            disabledFeature.appName === SwiftarrClientApp.tricordarr ||
            disabledFeature.appName === SwiftarrClientApp.all
          ) {
            return disabledFeature.featureName;
          }
        })
        .map(disabledFeature => {
          return disabledFeature.featureName;
        });
      setDisabledFeatures(ourFeatures);
    }
  }, [userNotificationData, username]);

  const getIsDisabled = (feature: SwiftarrFeature, clientApp?: SwiftarrClientApp) => {
    return isFeatureDisabledForApp(allDisabledFeatures, feature, clientApp ?? SwiftarrClientApp.tricordarr);
  };

  return (
    <FeatureContext.Provider
      value={{
        disabledFeatures,
        setDisabledFeatures,
        getIsDisabled,
      }}>
      {children}
    </FeatureContext.Provider>
  );
};
