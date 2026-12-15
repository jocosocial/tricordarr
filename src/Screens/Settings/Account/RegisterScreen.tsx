import {type RouteProp, useRoute} from '@react-navigation/native';
import type {FormikHelpers} from 'formik';
import React, {useCallback, useState} from 'react';
import {Text} from 'react-native-paper';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {UserCreateForm} from '#src/Components/Forms/User/UserCreateForm';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {OobeButtonsView} from '#src/Components/Views/OobeButtonsView';
import {RateLimitWarningView} from '#src/Components/Views/Warnings/RateLimitWarningView';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useTwitarrWebview} from '#src/Hooks/UI/useTwitarrWebview';
import {stashPendingSignIn} from '#src/Libraries/Account/PendingSignIn';
import {normalizeServerUrl} from '#src/Libraries/ServerUrl';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {
  OobeStackComponents,
  type OobeStackParamList,
  useOobeStack,
} from '#src/Navigation/Stacks/Oobe/OobeStackComponents';
import {useLoginMutation} from '#src/Queries/Auth/LoginMutations';
import {useUserCreateMutation} from '#src/Queries/User/UserMutations';
import type {LoginFormValues, UserCreateFormValues} from '#src/Types/FormValues';

/**
 * Create an account on a server (the route's, else the active session's) and log in to it. The
 * sign-in itself is left to RecoveryKeyScreen: signing in replaces the navigators, so the recovery
 * key has to be shown and acknowledged first. Like login, this adds the account beside any
 * existing ones rather than replacing them.
 */
export const RegisterScreen = () => {
  const createMutation = useUserCreateMutation();
  const loginMutation = useLoginMutation();
  const navigation = useCommonStack();
  const [refreshing, setRefreshing] = useState(false);
  const {serverUrl: sessionServerUrl} = useSwiftarrQueryClient();
  // Hooks rather than screen props, matching LoginScreen.
  const route = useRoute<RouteProp<OobeStackParamList, 'RegisterScreen'>>();
  const mode = route.params?.mode;
  const serverUrl = normalizeServerUrl(route.params?.serverUrl ?? sessionServerUrl);
  const {siteLogin} = useTwitarrWebview();

  // Same route name in both the setup and Settings stacks, so the Oobe navigator typing covers either.
  const oobeNavigation = useOobeStack();
  const onConductPress = useCallback(
    () => oobeNavigation.push(OobeStackComponents.oobeRegisterConductScreen, {mode, serverUrl, viewOnly: true}),
    [oobeNavigation, mode, serverUrl],
  );

  const onSubmit = useCallback(
    async (formValues: UserCreateFormValues, formikHelpers: FormikHelpers<UserCreateFormValues>) => {
      setRefreshing(true);
      try {
        const userCreateResponse = await createMutation.mutateAsync({
          serverUrl,
          ...formValues,
          agreeToTerms: formValues.agreedToConduct,
        });
        const loginValues: LoginFormValues = {
          username: formValues.username,
          password: formValues.password,
        };
        const response = await loginMutation.mutateAsync({serverUrl, ...loginValues});
        const siteCookie = await siteLogin(loginValues, serverUrl);
        navigation.replace(CommonStackComponents.recoveryKeyScreen, {
          recoveryKey: userCreateResponse.data.recoveryKey,
          username: userCreateResponse.data.username,
          serverUrl,
          pendingSignInID: stashPendingSignIn({token: response.data, siteCookie}),
          mode,
        });
      } catch {
        // The mutations' own onError already showed the failure.
      } finally {
        formikHelpers.setSubmitting(false);
        setRefreshing(false);
      }
    },
    [createMutation, loginMutation, serverUrl, siteLogin, mode, navigation],
  );

  return (
    <AppView disablePreRegistrationWarning={!!mode}>
      <RateLimitWarningView error={createMutation.error} submittedAt={createMutation.submittedAt} />
      <RateLimitWarningView error={loginMutation.error} submittedAt={loginMutation.submittedAt} />
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl enabled={false} refreshing={refreshing} />}>
        <PaddedContentView padTop={true}>
          <Text>
            Your Twitarr registration code was sent to you via e-mail. If you did not receive your registration code or
            do not have access to your e-mail, go to the JoCo Cruise Info Desk for assistance.
          </Text>
        </PaddedContentView>
        <PaddedContentView>
          <Text>
            Your registration code can only be used once. Do not share it with others. You will be held accountable for
            the actions of ANYONE using your code.
          </Text>
        </PaddedContentView>
        <PaddedContentView>
          <Text>
            If you need an additional code to create an additional account, please request one at the JoCo Cruise Info
            Desk.
          </Text>
        </PaddedContentView>
        <UserCreateForm onSubmit={onSubmit} onConductPress={onConductPress} />
      </ScrollingContentView>
      {mode && <OobeButtonsView leftOnPress={() => navigation.goBack()} leftDisabled={refreshing} />}
    </AppView>
  );
};
