import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {SiteUIScreenBase} from '#src/Screens/SiteUI/SiteUIScreenBase';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.siteUIScreen>;

export const SiteUIScreen = ({route}: Props) => {
  const {serverUrl} = useSwiftarrQueryClient();

  const getInitialUrl = () => {
    let newUrl = serverUrl;

    if (route.params?.moderate) {
      newUrl += '/moderate';
    } else if (route.params?.admin) {
      newUrl += '/admin';
    }

    if (route.params?.resource) {
      newUrl += `/${route.params?.resource}`;

      if (route.params?.id) {
        newUrl += `/${route.params?.id}`;

        if (route.params?.action) {
          newUrl += `/${route.params?.action}`;
        }
      }
    }
    return newUrl;
  };

  return <SiteUIScreenBase initialUrl={getInitialUrl()} initialKey={route.params?.timestamp} />;
};
