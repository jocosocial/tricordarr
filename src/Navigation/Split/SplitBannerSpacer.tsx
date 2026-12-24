import React, {useContext} from 'react';
import {View} from 'react-native';

import {SplitStateContext} from '#src/Navigation/Split/Panes';

/** The room a pane leaves below its header for the banners the split view draws across both panes. */
export const SplitBannerSpacer = () => {
  const height = useContext(SplitStateContext)?.bannerHeight ?? 0;
  return <View style={{height}} />;
};
