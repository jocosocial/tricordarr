import {useNavigation} from '@react-navigation/native';
import type {StackNavigationProp} from '@react-navigation/stack';

import type {CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {NoDrawerParams, Optional, WithElevation, WithScrollToTopIntent} from '#src/Types/RouteParams';

export type ChatStackParamList = CommonStackParamList & {
  SeamailListScreen: WithElevation<
    WithScrollToTopIntent<
      NoDrawerParams & {
        onlyNew?: boolean;
      }
    >
  >;
  SeamailSearchScreen: Optional<{
    forUser?: string;
  }>;
  KrakenTalkReceiveScreen: {
    callID: string;
    callerUserID: string;
    callerUsername: string;
  };
};

export enum ChatStackScreenComponents {
  seamailListScreen = 'SeamailListScreen',
  seamailSearchScreen = 'SeamailSearchScreen',
  krakenTalkReceiveScreen = 'KrakenTalkReceiveScreen',
}

export const useChatStack = () => useNavigation<StackNavigationProp<ChatStackParamList>>();
