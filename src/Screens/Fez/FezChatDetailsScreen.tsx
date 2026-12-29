import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {FezParticipantAddItem} from '#src/Components/Lists/Items/Fez/FezParticipantAddItem';
import {FezParticipantListItem} from '#src/Components/Lists/Items/Fez/FezParticipantListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {FezChatDetailsScreenActionsMenu} from '#src/Components/Menus/Fez/FezChatDetailsScreenActionsMenu';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSocket} from '#src/Context/Contexts/SocketContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {FezType} from '#src/Enums/FezType';
import {useFezAlert} from '#src/Hooks/Fez/useFezAlert';
import {useFezData} from '#src/Hooks/Fez/useFezData';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {alertRemoveParticipant} from '#src/Libraries/Alerts/FezAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {WebSocketState} from '#src/Libraries/Network/Websockets';
import {FezIDParamsSchema} from '#src/Navigation/RouteParams/LfgRouteParams';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useFezParticipantMutation} from '#src/Queries/Fez/Management/FezManagementUserMutations';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {RouteParamsScreen} from '#src/Screens/Checkpoint/RouteParamsScreen';
import type {FezData, UserHeader} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.fezChatDetailsScreen>;

/**
 * @TODO This needs a proper DisabledFeatureScreen wrapper but we dont have unique routes.
 * Consider passing the entire FezData for typing? or just FezType?
 */
export const FezChatDetailsScreen = (props: Props) => {
  return (
    <RouteParamsScreen schema={FezIDParamsSchema} urlPath={`/lfg/${props.route.params.fezID}`}>
      <DisabledFeatureScreen feature={SwiftarrFeature.friendlyfez} urlPath={`/lfg/${props.route.params.fezID}`}>
        <FezChatDetailsScreenInner {...props} />
      </DisabledFeatureScreen>
    </RouteParamsScreen>
  );
};

/** The details screen once its route params are known to be valid. */
const FezChatDetailsScreenInner = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const params = useRouteParamsValue(FezIDParamsSchema);
  const participantMutation = useFezParticipantMutation();
  // This overrides the default query options of refetchOnFocus and refetchOnMount. Since the user
  // just came from the chat screen the data is probably fresh enough to be just fine.
  const {fezData, refetch, isFetching, isOwner} = useFezData({fezID: params.fezID, queryOptions: {}});
  const {fezSockets} = useSocket();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch, isRefreshing: isFetching});

  const {confirmLeave, leaveIsPending} = useFezAlert(fezData);
  const {currentUserID} = useSession();
  const busy = participantMutation.isPending || leaveIsPending;

  /** Confirms, then removes someone other than the current user. */
  const onParticipantRemove = (fez: FezData, user: UserHeader) => {
    alertRemoveParticipant(user.username, fez.title, () =>
      participantMutation.mutate({action: 'remove', fezID: fez.fezID, userID: user.userID}),
    );
  };

  /** TRUE for the person whose removal, or own leaving, is in flight. */
  const isRemoving = (userID: string) =>
    (participantMutation.isPending && participantMutation.variables?.userID === userID) ||
    (leaveIsPending && userID === currentUserID);

  const getHeaderRight = useCallback(() => {
    if (!fezData) {
      return <></>;
    }
    return (
      <View>
        <MaterialHeaderButtons left>
          <FezChatDetailsScreenActionsMenu fez={fezData} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [fezData]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getHeaderRight,
    });
  }, [getHeaderRight, navigation]);

  if (!fezData) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  const manageUsers = fezData.fezType === FezType.open && isOwner;
  // The server refuses every change to who is in a closed chat.
  const canChangeMembers = fezData.fezType !== FezType.closed;

  const fezSocket = fezSockets[fezData.fezID];

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <RowGroup>
          <DataFieldListItem title={'Title'} description={fezData.title} />
          <DataFieldListItem title={'Type'} description={fezData.fezType} />
          {fezData.members && <DataFieldListItem title={'Total Posts'} description={fezData.members?.postCount} />}
          <DataFieldListItem
            title={'Websocket'}
            description={fezSocket ? WebSocketState[fezSocket.readyState as keyof typeof WebSocketState] : 'undefined'}
          />
        </RowGroup>
        <RowGroup title={'Participants'}>
          {manageUsers && (
            <FezParticipantAddItem
              onPress={() => {
                openPath(AppPaths.seamailAddParticipant(fezData.fezID));
              }}
            />
          )}
          {fezData.members &&
            fezData.members.participants.map(u => (
              <FezParticipantListItem
                onRemove={canChangeMembers ? () => onParticipantRemove(fezData, u) : undefined}
                onLeave={canChangeMembers ? confirmLeave : undefined}
                busy={busy}
                isRemoving={isRemoving(u.userID)}
                key={u.userID}
                user={u}
                owner={fezData.owner}
                onPress={() => openPath(AppPaths.userProfile(u.userID))}
              />
            ))}
        </RowGroup>
      </ScrollingContentView>
    </AppView>
  );
};
