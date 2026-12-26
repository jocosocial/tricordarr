import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';
import {Text} from 'react-native-paper';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {UserMatchSearchBar} from '#src/Components/Search/UserSearchBar/UserMatchSearchBar';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {useFezData} from '#src/Hooks/Fez/useFezData';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {AppPaths} from '#src/Libraries/AppPaths';
import {LfgAddParticipantParamsSchema} from '#src/Navigation/RouteParams/LfgRouteParams';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useFezParticipantMutation} from '#src/Queries/Fez/Management/FezManagementUserMutations';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {RouteParamsScreen} from '#src/Screens/Checkpoint/RouteParamsScreen';
import type {UserHeader} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.lfgAddParticipantScreen>;

/**
 * Adds users to an LFG. Wraps the form in the route-params gate.
 */
export const LfgAddParticipantScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpPath={AppPaths.lfgHelp()}>
      <RouteParamsScreen schema={LfgAddParticipantParamsSchema} urlPath={`/lfg/${props.route.params.fezID}/members`}>
        <DisabledFeatureScreen
          feature={SwiftarrFeature.friendlyfez}
          urlPath={`/lfg/${props.route.params.fezID}/members`}>
          <LfgAddParticipantScreenInner {...props} />
        </DisabledFeatureScreen>
      </RouteParamsScreen>
    </PreRegistrationScreen>
  );
};

/**
 * The form for adding participants to the LFG in the route params.
 */
const LfgAddParticipantScreenInner = ({navigation}: Props) => {
  const params = useRouteParamsValue(LfgAddParticipantParamsSchema);
  const participantMutation = useFezParticipantMutation();
  const {fezData: lfg} = useFezData({fezID: params.fezID});

  const onPress = (user: UserHeader) => {
    participantMutation.mutate(
      {
        action: 'add',
        fezID: params.fezID,
        userID: user.userID,
      },
      {
        onSuccess: () => {
          navigation.goBack();
        },
      },
    );
  };

  if (!lfg || !lfg.members) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={participantMutation.isPending} />}>
        <PaddedContentView padTop={true}>
          <Text>
            Don't just add random people to your {FezTypeHelpers.getChatTypeString(params.fezType)}. It's not nice.
            Anyone you add should already expect to be added or know you.
          </Text>
        </PaddedContentView>
        <PaddedContentView padSides={false}>
          <UserMatchSearchBar
            testID={'lfgAddParticipant-input'}
            excludeHeaders={lfg.members.participants || []}
            onPress={onPress}
          />
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};
