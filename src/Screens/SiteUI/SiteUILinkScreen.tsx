import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {joinUrl} from '#src/Libraries/UrlParser';
import type {CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {SiteUIScreenBase} from '#src/Screens/SiteUI/SiteUIScreenBase';

type Props = StackScreenProps<CommonStackParamList>;

export const SiteUILinkScreen = ({route}: Props) => {
  const {serverUrl} = useSwiftarrQueryClient();
  return <SiteUIScreenBase initialUrl={joinUrl(serverUrl, route.path)} />;
};
