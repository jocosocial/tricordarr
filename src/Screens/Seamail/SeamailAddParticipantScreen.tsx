import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {UserMatchSearchBar} from '#src/Components/Search/UserSearchBar/UserMatchSearchBar';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useFezData} from '#src/Hooks/Fez/useFezData';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useFezParticipantMutation} from '#src/Queries/Fez/Management/FezManagementUserMutations';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {FezData, UserHeader} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.seamailAddParticipantScreen>;

export const SeamailAddParticipantScreen = (props: Props) => {
  // Yes this is an /lfg route.
  return (
    <PreRegistrationScreen helpPath={AppPaths.seamailHelp()}>
      <DisabledFeatureScreen feature={SwiftarrFeature.seamail} urlPath={`/lfg/${props.route.params.fezID}/members`}>
        <SeamailAddParticipantLoader {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

/**
 * Loads the chat by ID, from the cache the details screen filled, for the participants to leave out of the search.
 */
const SeamailAddParticipantLoader = (props: Props) => {
  const {fezData, error, refetch} = useFezData({fezID: props.route.params.fezID});
  return (
    <LoadGateView data={fezData} error={error} refetch={refetch} errorMessage={'Unable to load this chat.'}>
      {fez => <SeamailAddParticipantScreenInner {...props} fez={fez} />}
    </LoadGateView>
  );
};

const SeamailAddParticipantScreenInner = ({route, navigation, fez}: Props & {fez: FezData}) => {
  const participantMutation = useFezParticipantMutation();

  const onPress = (user: UserHeader) => {
    participantMutation.mutate(
      {
        action: 'add',
        fezID: route.params.fezID,
        userID: user.userID,
      },
      {
        onSuccess: () => {
          navigation.goBack();
        },
      },
    );
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <PaddedContentView padTop={true} padSides={false}>
          <UserMatchSearchBar
            testID={'seamailAddParticipant-input'}
            excludeHeaders={fez.members?.participants || []}
            onPress={onPress}
          />
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};
