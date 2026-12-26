import type {StackScreenProps} from '@react-navigation/stack';
import React, {useEffect} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {UserListItem} from '#src/Components/Lists/Items/User/UserListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useRoles} from '#src/Context/Contexts/RoleContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useClipboard} from '#src/Hooks/UI/useClipboard';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {displayString} from '#src/Libraries/RegistrationCode';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUnlockRegCodeMutation} from '#src/Queries/Admin/RegCodeMutations';
import {useRegCodeForUserQuery} from '#src/Queries/Admin/RegCodeQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.userRegCodeScreen>;

/**
 * Per-user registration code detail. The checkpoint matches Swiftarr's `guardCanManageAccounts`
 * on the `regcodes/findbyuser` and `regcodes/unlock` endpoints this screen calls: TwitarrTeam and
 * above, or the Account Manager role. Everyone else would get a 403.
 */
export const UserRegCodeScreen = (props: Props) => {
  const {hasAccountManager} = useRoles();
  const {hasTwitarrTeam} = usePrivilege();

  return (
    <PreRegistrationScreen helpPath={AppPaths.registrationCodeHelp()}>
      <DisabledFeatureScreen
        feature={SwiftarrFeature.users}
        urlPath={`/admin/regcodes/showuser/${props.route.params.userID}`}>
        <NoAccessScreen hasAccess={hasAccountManager || hasTwitarrTeam}>
          <UserRegCodeScreenInner {...props} />
        </NoAccessScreen>
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

/**
 * Per-user registration code, related accounts, and password-recovery unlock.
 */
const UserRegCodeScreenInner = ({route, navigation}: Props) => {
  const openPath = useOpenPath();
  const {data} = useRegCodeForUserQuery({userID: route.params.userID});
  const {setSnackbarPayload} = useSnackbar();
  const unlockMutation = useUnlockRegCodeMutation();
  const {setString} = useClipboard();
  const getNavButtons = useAdminHeaderButtons(AppPaths.registrationCodeHelp());

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const handleUnlock = () => {
    unlockMutation.mutate(
      {userID: route.params.userID},
      {
        onSuccess: () => {
          setSnackbarPayload({message: 'Password reset unlocked.', messageType: 'success'});
        },
      },
    );
  };

  const accountCreatedAt = data?.accountCreatedAt ? new Date(data.accountCreatedAt).toLocaleString() : undefined;

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        {!!(data || accountCreatedAt) && (
          <RowGroup title={'Code'}>
            {data && (
              <DataFieldListItem
                title={'Registration Code'}
                description={displayString(data.regCode)}
                inline={true}
                onLongPress={() => setString(displayString(data.regCode))}
              />
            )}
            {accountCreatedAt && (
              <DataFieldListItem title={'Account Created'} description={accountCreatedAt} inline={true} />
            )}
            {data && (
              <DataFieldListItem
                title={'Used for Password Reset'}
                description={data.hasUsedRegCodeForPasswordRecovery ? 'Yes' : 'No'}
                inline={true}
              />
            )}
          </RowGroup>
        )}
        <PaddedContentView>
          <PrimaryActionButton
            testID={'unlock-button'}
            buttonText={'Unlock'}
            onPress={handleUnlock}
            disabled={!data?.hasUsedRegCodeForPasswordRecovery || unlockMutation.isPending}
            isLoading={unlockMutation.isPending}
          />
        </PaddedContentView>
        {!!data?.users.length && (
          <RowGroup title={'Related Accounts'}>
            {data.users.map(user => (
              <UserListItem
                key={user.userID}
                userHeader={user}
                onPress={() => openPath(AppPaths.userProfile(user.userID))}
              />
            ))}
          </RowGroup>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
