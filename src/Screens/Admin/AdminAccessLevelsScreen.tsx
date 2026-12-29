import type {StackScreenProps} from '@react-navigation/stack';
import React, {useEffect} from 'react';
import {Text} from 'react-native-paper';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {AdminUserManageList} from '#src/Components/Lists/Items/Admin/AdminUserManageList';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {UserAccessLevel} from '#src/Enums/UserAccessLevel';
import {UserAccessLevelHelpers} from '#src/Helpers/Enums/UserAccessLevelHelpers';
import {useAdminAccess} from '#src/Hooks/Admin/useAdminAccess';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {alertDemoteUser, alertPromoteUser} from '#src/Libraries/Alerts/AdminAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {
  useDemoteUserAccessMutation,
  usePromoteUserAccessMutation,
  type UserAccessPromoteTarget,
} from '#src/Queries/Admin/UserAccessMutations';
import {useModeratorsQuery, useTHOQuery, useTwitarrTeamQuery} from '#src/Queries/Admin/UserAccessQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {UserHeader} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.adminAccessLevelsScreen>;

export const AdminAccessLevelsScreen = (props: Props) => {
  const {hasTHO} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTHO}>
        <AdminAccessLevelsScreenInner {...props} />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminAccessLevelsScreenInner = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const {data: moderators, refetch: refetchMods, isLoading: loadingMods} = useModeratorsQuery();
  const {data: twitarrTeam, refetch: refetchTeam, isLoading: loadingTeam} = useTwitarrTeamQuery();
  const {data: tho, refetch: refetchTho, isLoading: loadingTho} = useTHOQuery();
  const {refreshing, onRefresh} = useRefresh({
    refresh: async () => {
      await Promise.all([refetchMods(), refetchTeam(), refetchTho()]);
    },
  });
  const promoteMutation = usePromoteUserAccessMutation();
  const demoteMutation = useDemoteUserAccessMutation();
  const busy = promoteMutation.isPending || demoteMutation.isPending;
  const demotingUserID = demoteMutation.isPending ? demoteMutation.variables?.userID : undefined;
  const {canPromoteTHO} = useAdminAccess();
  const {setSnackbarPayload} = useSnackbar();
  const getNavButtons = useAdminHeaderButtons();

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const openProfile = (user: UserHeader) => {
    openPath(AppPaths.userProfile(user.userID));
  };

  const promote = (user: UserHeader, target: UserAccessPromoteTarget) => {
    alertPromoteUser(UserAccessLevelHelpers.getLabel(target), user.username, () =>
      promoteMutation.mutate(
        {user, target},
        {
          onSuccess: () => {
            setSnackbarPayload({
              message: `${user.username} promoted to ${UserAccessLevelHelpers.getLabel(target)}.`,
              messageType: 'success',
            });
          },
        },
      ),
    );
  };

  const demote = (user: UserHeader) => {
    alertDemoteUser(user.username, () =>
      demoteMutation.mutate(user, {
        onSuccess: () => {
          setSnackbarPayload({message: `${user.username} demoted to Verified.`, messageType: 'success'});
        },
      }),
    );
  };

  if ((loadingMods || loadingTeam || loadingTho) && !moderators && !twitarrTeam && !tho) {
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
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <PaddedContentView padTop={true}>
          <Text>
            Only verified users can be promoted. Demote returns a user to Verified. Promoting to THO requires the admin
            account.
          </Text>
        </PaddedContentView>
        <AdminUserManageList
          title={'Moderators'}
          users={moderators}
          onPressUser={openProfile}
          onAdd={user => promote(user, UserAccessLevel.moderator)}
          onRemove={demote}
          removeText={'Demote'}
          busy={busy}
          removingUserID={demotingUserID}
          canModify={true}
          searchTestID={'promoteModerator-search'}
          searchLabel={'Promote to Moderator'}
          emptyText={'No moderators.'}
        />
        <AdminUserManageList
          title={'TwitarrTeam'}
          users={twitarrTeam}
          onPressUser={openProfile}
          onAdd={user => promote(user, UserAccessLevel.twitarrteam)}
          onRemove={demote}
          removeText={'Demote'}
          busy={busy}
          removingUserID={demotingUserID}
          canModify={true}
          searchTestID={'promoteTwitarrTeam-search'}
          searchLabel={'Promote to TwitarrTeam'}
          emptyText={'No TwitarrTeam members.'}
        />
        <AdminUserManageList
          title={'THO'}
          users={tho}
          onPressUser={openProfile}
          onAdd={user => promote(user, UserAccessLevel.tho)}
          onRemove={demote}
          removeText={'Demote'}
          busy={busy}
          removingUserID={demotingUserID}
          canModify={canPromoteTHO}
          searchTestID={'promoteTHO-search'}
          searchLabel={'Promote to THO'}
          emptyText={'No THO members.'}
        />
      </ScrollingContentView>
    </AppView>
  );
};
