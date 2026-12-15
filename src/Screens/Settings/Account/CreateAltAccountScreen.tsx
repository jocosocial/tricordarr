import {useNavigation} from '@react-navigation/native';
import type {FormikHelpers} from 'formik';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Text} from 'react-native-paper';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {AltAccountCreateForm} from '#src/Components/Forms/User/AltAccountCreateForm';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {RateLimitWarningView} from '#src/Components/Views/Warnings/RateLimitWarningView';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useTwitarrWebview} from '#src/Hooks/UI/useTwitarrWebview';
import {MAX_ACCOUNTS, MAX_ACCOUNTS_MESSAGE} from '#src/Libraries/Account';
import {
  alertAltAccountCreated,
  alertAltAccountDeviceFull,
  alertAltAccountLoginFailed,
} from '#src/Libraries/Alerts/AuthAlerts';
import {SettingsStackScreenComponents, useSettingsStack} from '#src/Navigation/Stacks/Settings/SettingsStackComponents';
import {useLoginMutation} from '#src/Queries/Auth/LoginMutations';
import {useUserAddMutation} from '#src/Queries/User/UserMutations';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import type {AltAccountCreateFormValues} from '#src/Types/FormValues';

/**
 * Create an alt account owned by the signed-in account, then offer to add it to this device
 * (switching to it or not).
 */
export const CreateAltAccountScreen = () => {
  return (
    <LoggedInScreen>
      <CreateAltAccountScreenInner />
    </LoggedInScreen>
  );
};

const CreateAltAccountScreenInner = () => {
  const navigation = useNavigation();
  const settingsNavigation = useSettingsStack();
  const {serverUrl} = useSwiftarrQueryClient();
  const {accounts, signIn, addAccount} = useSession();
  const addMutation = useUserAddMutation();
  const loginMutation = useLoginMutation();
  const {fetchSiteCookie} = useTwitarrWebview();
  const {setSnackbarPayload} = useSnackbar();
  const [busy, setBusy] = useState(false);
  // Switching accounts remounts the session scope, taking this screen with it.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  /**
   * Log in to the new alt and add it to this device, switching to it when `activate` is set.
   */
  const addToDevice = useCallback(
    async (values: AltAccountCreateFormValues, activate: boolean) => {
      const loginValues = {username: values.username, password: values.password};
      setBusy(true);
      try {
        const response = await loginMutation.mutateAsync({serverUrl, ...loginValues});
        // Not installed in the webview: that would replace the active user's web session. Switching
        // to the account later installs its stored cookie.
        const siteCookie = await fetchSiteCookie(loginValues, serverUrl);
        if (activate) {
          const account = await signIn(serverUrl, response.data, {siteCookie});
          setSnackbarPayload({
            message: `Signed in as ${account.username || values.username}`,
            messageType: 'success',
            duration: 3000,
          });
        } else {
          await addAccount(serverUrl, response.data, {siteCookie});
          setSnackbarPayload({message: `Added ${values.username}`, messageType: 'success', duration: 3000});
        }
        if (mounted.current) {
          navigation.goBack();
        }
      } catch {
        alertAltAccountLoginFailed(values.username, () =>
          settingsNavigation.push(SettingsStackScreenComponents.loginScreen, {serverUrl, username: values.username}),
        );
      } finally {
        if (mounted.current) {
          setBusy(false);
        }
      }
    },
    [loginMutation, serverUrl, fetchSiteCookie, signIn, addAccount, setSnackbarPayload, navigation, settingsNavigation],
  );

  const onSubmit = useCallback(
    async (values: AltAccountCreateFormValues, formikHelpers: FormikHelpers<AltAccountCreateFormValues>) => {
      try {
        await addMutation.mutateAsync({username: values.username, password: values.password});
        if (accounts.length >= MAX_ACCOUNTS) {
          alertAltAccountDeviceFull(values.username, MAX_ACCOUNTS_MESSAGE);
          navigation.goBack();
          return;
        }
        const choice = await alertAltAccountCreated(values.username);
        if (choice === 'later') {
          navigation.goBack();
        } else {
          await addToDevice(values, choice === 'switch');
        }
      } catch {
        // The mutation's own onError already showed the failure.
      } finally {
        formikHelpers.setSubmitting(false);
      }
    },
    [addMutation, accounts.length, addToDevice, navigation],
  );

  return (
    <AppView>
      <RateLimitWarningView error={loginMutation.error} submittedAt={loginMutation.submittedAt} />
      <ScrollingContentView isStack={true} refreshControl={<AppRefreshControl enabled={false} refreshing={busy} />}>
        <PaddedContentView padTop={true} padBottom={false}>
          <Text>
            An alt account is a second account that belongs to you, for example to post as a persona. It shares this
            account's access level, recovery key and registration, and each account has its own profile, seamails and
            settings. Swiftarr limits how many alts one account can have.
          </Text>
        </PaddedContentView>
        <AltAccountCreateForm onSubmit={onSubmit} />
      </ScrollingContentView>
    </AppView>
  );
};
