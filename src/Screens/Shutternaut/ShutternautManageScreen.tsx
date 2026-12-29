import type {StackScreenProps} from '@react-navigation/stack';
import React, {useEffect} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {UserRoleManageView} from '#src/Components/Views/UserRoles/UserRoleManageView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useRoles} from '#src/Context/Contexts/RoleContext';
import {UserRoleType} from '#src/Enums/UserRoleType';
import {UserRoleTypeHelpers} from '#src/Helpers/Enums/UserRoleTypeHelpers';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useAddShutternautMutation, useRemoveShutternautMutation} from '#src/Queries/Admin/UserRoleMutations';
import {useShutternautsQuery} from '#src/Queries/Admin/UserRoleQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.shutternautManageScreen>;

/**
 * Lets a Shutternaut Manager grant and revoke the Shutternaut role. Native counterpart to Swiftarr's
 * `/userrole/shutternaut/manage`.
 *
 * Open to Shutternaut Managers and TwitarrTeam and above, matching the rest of the Shutternaut
 * hub. Swiftarr's `/users/userrole/shutternaut` currently checks for the `shutternautmanager` role
 * only, so TwitarrTeam without that role will get an error until the API allows them.
 * THO can also manage roles through Server Admin.
 *
 * No PreRegistrationScreen checkpoint: Swiftarr marks the site route `setUsedForPreregistration()`.
 */
export const ShutternautManageScreen = (props: Props) => {
  const {hasShutternautManager} = useRoles();
  const {hasTwitarrTeam} = usePrivilege();

  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasShutternautManager || hasTwitarrTeam}>
        <ShutternautManageScreenInner {...props} />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const ShutternautManageScreenInner = ({navigation}: Props) => {
  const {data, refetch, isLoading} = useShutternautsQuery();
  const addMutation = useAddShutternautMutation();
  const removeMutation = useRemoveShutternautMutation();
  const getNavButtons = useAdminHeaderButtons(AppPaths.shutternautHelp());

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  return (
    <UserRoleManageView
      roleName={UserRoleTypeHelpers.getLabel(UserRoleType.shutternaut)}
      users={data}
      isLoading={isLoading}
      refetch={refetch}
      addRole={user => addMutation.mutateAsync({user})}
      removeRole={user => removeMutation.mutateAsync({user})}
      busy={addMutation.isPending || removeMutation.isPending}
      removingUserID={removeMutation.isPending ? removeMutation.variables?.user.userID : undefined}
    />
  );
};
