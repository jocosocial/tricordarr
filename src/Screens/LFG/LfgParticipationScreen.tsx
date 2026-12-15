import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {FezParticipantAddItem} from '#src/Components/Lists/Items/Fez/FezParticipantAddItem';
import {FezParticipantListItem} from '#src/Components/Lists/Items/Fez/FezParticipantListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ErrorView} from '#src/Components/Views/Static/ErrorView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {useFezAlert} from '#src/Hooks/Fez/useFezAlert';
import {useFezData} from '#src/Hooks/Fez/useFezData';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useScrollToTopIntent} from '#src/Hooks/List/useScrollToTopIntent';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {FezIDParamsSchema} from '#src/Navigation/RouteParams/LfgRouteParams';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {lfgJoinedListScrollFilter, LfgStackComponents} from '#src/Navigation/Stacks/Lfg/LfgStackComponents';
import {useFezMembershipMutation} from '#src/Queries/Fez/FezMembershipQueries';
import {useFezParticipantMutation} from '#src/Queries/Fez/Management/FezManagementUserMutations';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {RouteParamsScreen} from '#src/Screens/Checkpoint/RouteParamsScreen';
import type {FezData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.lfgParticipationScreen>;

/**
 * Who is in an LFG. Wraps the list in the route-params gate.
 */
export const LfgParticipationScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpScreen={CommonStackComponents.lfgHelpScreen}>
      <RouteParamsScreen schema={FezIDParamsSchema} urlPath={`/lfg/${props.route.params.fezID}`}>
        <DisabledFeatureScreen feature={SwiftarrFeature.friendlyfez} urlPath={`/lfg/${props.route.params.fezID}`}>
          <LfgParticipationScreenInner {...props} />
        </DisabledFeatureScreen>
      </RouteParamsScreen>
    </PreRegistrationScreen>
  );
};

/**
 * The participants and waitlist of the LFG in the route params.
 */
const LfgParticipationScreenInner = ({navigation}: Props) => {
  const params = useRouteParamsValue(FezIDParamsSchema);
  const {
    fezData: lfg,
    error,
    refetch,
    isFetching,
    isParticipant,
    isWaitlist,
    isFull,
    isMember,
  } = useFezData({
    fezID: params.fezID,
  });
  const {refreshing, setRefreshing, onRefresh} = useRefresh({
    refresh: refetch,
    isRefreshing: isFetching,
  });
  const participantMutation = useFezParticipantMutation();
  const {currentUserID} = useSession();
  const {confirmLeave} = useFezAlert(lfg);
  const membershipMutation = useFezMembershipMutation();
  const dispatchScrollToTop = useScrollToTopIntent();

  const onParticipantRemove = (fezData: FezData, userID: string) => {
    // Call the join/unjoin if you are working on yourself.
    if (userID === currentUserID) {
      confirmLeave();
      return;
    }
    // Call the add/remove if you are working on others.
    setRefreshing(true);
    participantMutation.mutate(
      {
        action: 'remove',
        fezID: fezData.fezID,
        userID: userID,
      },
      {
        onSuccess: () => {
          dispatchScrollToTop(LfgStackComponents.lfgListScreen, lfgJoinedListScrollFilter);
        },
        onSettled: () => setRefreshing(false),
      },
    );
  };

  const getNavButtons = useCallback(
    () => (
      <View>
        <MaterialHeaderButtons left>
          <Item
            title={'Help'}
            iconName={AppIcons.help}
            onPress={() => navigation.push(CommonStackComponents.lfgParticipationHelpScreen)}
          />
        </MaterialHeaderButtons>
      </View>
    ),
    [navigation],
  );

  const handleJoin = useCallback(() => {
    if (!lfg || !currentUserID) {
      return;
    }
    if (isParticipant) {
      confirmLeave();
    } else {
      setRefreshing(true);
      membershipMutation.mutate(
        {
          fezID: lfg.fezID,
          action: 'join',
        },
        {
          onSuccess: () => {
            dispatchScrollToTop(LfgStackComponents.lfgListScreen, lfgJoinedListScrollFilter);
          },
          onSettled: () => setRefreshing(false),
        },
      );
    }
  }, [lfg, membershipMutation, isParticipant, confirmLeave, dispatchScrollToTop, setRefreshing, currentUserID]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  if (!lfg || !lfg.members) {
    // A group the user can't see fails to load, and one they aren't in comes back without its members. Either would
    // otherwise load forever, which a link to this screen can reach.
    if (lfg || error) {
      return (
        <ErrorView
          message={lfg ? 'Only participants can see who is in this group.' : 'Unable to load this group.'}
          refreshing={refreshing}
          onRefresh={onRefresh}
          onRetry={lfg ? undefined : onRefresh}
        />
      );
    }
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  const manageUsers = lfg.owner.userID === currentUserID;
  const isUnlimited = lfg.maxParticipants === 0;

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <DataFieldListItem title={'Title'} description={lfg.title} />
        <DataFieldListItem title={'Hosted By'} />
        <FezParticipantListItem
          onPress={() =>
            navigation.push(CommonStackComponents.userProfileScreen, {
              userID: lfg.owner.userID,
            })
          }
          user={lfg.owner}
          owner={lfg.owner}
        />
        {FezTypeHelpers.isLFGType(lfg.fezType) && (
          <>
            <DataFieldListItem title={'Minimum Needed'} description={lfg.minParticipants} />
            <DataFieldListItem
              title={'Maximum Allowed'}
              description={lfg.maxParticipants === 0 ? 'Unlimited' : lfg.maxParticipants}
            />
          </>
        )}
        <DataFieldListItem title={`Participants (${lfg.participantCount})`} />
        <PaddedContentView padSides={false}>
          <ListSection>
            {manageUsers && !isFull && (
              <FezParticipantAddItem
                onPress={() =>
                  navigation.push(CommonStackComponents.lfgAddParticipantScreen, {
                    fezID: lfg.fezID,
                    fezType: lfg.fezType,
                  })
                }
              />
            )}
            {!isMember && !isFull && FezTypeHelpers.isLFGType(lfg.fezType) && (
              <FezParticipantAddItem onPress={handleJoin} title={'Join this LFG'} />
            )}
            {lfg.members.participants.map(u => (
              <FezParticipantListItem
                onRemove={() => onParticipantRemove(lfg, u.userID)}
                key={u.userID}
                user={u}
                owner={lfg.owner}
                onPress={() => navigation.push(CommonStackComponents.userProfileScreen, {userID: u.userID})}
              />
            ))}
          </ListSection>
        </PaddedContentView>
        {isFull && !isUnlimited && (
          <>
            <DataFieldListItem title={`Waitlist (${lfg.members.waitingList.length})`} />
            <PaddedContentView padSides={false}>
              <ListSection>
                {manageUsers && (
                  <FezParticipantAddItem
                    onPress={() =>
                      navigation.push(CommonStackComponents.lfgAddParticipantScreen, {
                        fezID: lfg.fezID,
                        fezType: lfg.fezType,
                      })
                    }
                  />
                )}
                {!isMember && !isWaitlist && isFull && FezTypeHelpers.isLFGType(lfg.fezType) && (
                  <FezParticipantAddItem onPress={handleJoin} title={'Join this LFG'} />
                )}
                {lfg.members.waitingList.map(u => (
                  <FezParticipantListItem
                    onRemove={() => onParticipantRemove(lfg, u.userID)}
                    key={u.userID}
                    user={u}
                    owner={lfg.owner}
                    onPress={() => navigation.push(CommonStackComponents.userProfileScreen, {userID: u.userID})}
                  />
                ))}
              </ListSection>
            </PaddedContentView>
          </>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
