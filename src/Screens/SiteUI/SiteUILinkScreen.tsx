import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {joinUrl} from '#src/Libraries/UrlParser';
import type {CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {SiteUIScreenBase} from '#src/Screens/SiteUI/SiteUIScreenBase';

type Props = StackScreenProps<CommonStackParamList>;

/**
 * Opens a link the app has no native screen for in the site UI. Keyed by the link's path, because a new link
 * opened while this screen is already on the stack reuses it with a new path, and the WebView only reads its
 * initial URL when it mounts.
 */
export const SiteUILinkScreen = ({route}: Props) => {
  const {serverUrl} = useSwiftarrQueryClient();
  return <SiteUIScreenBase key={route.path} initialUrl={joinUrl(serverUrl, route.path)} />;
};
