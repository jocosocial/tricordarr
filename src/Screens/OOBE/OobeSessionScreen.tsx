import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';
import {Text} from 'react-native-paper';

import {HeaderBackButton} from '#src/Components/Buttons/HeaderButtons/HeaderBackButton';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AnonymousSessionView} from '#src/Components/Views/AnonymousSessionView';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {OobeButtonsView} from '#src/Components/Views/OobeButtonsView';
import {SignedInAccountView} from '#src/Components/Views/SignedInAccountView';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {OobeStackComponents, OobeStackParamList} from '#src/Navigation/Stacks/Oobe/OobeStackComponents';

type Props = StackScreenProps<OobeStackParamList, typeof OobeStackComponents.oobeSessionScreen>;

/**
 * The end of the account step, for a flow that has steps after it: shows the session the commit
 * produced, signed in or not, before carrying on. Account changes are left to Settings > Accounts.
 * Its route keeps the flow's mode, which is how a resumed flow knows which one it is.
 */
export const OobeSessionScreen = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const {currentAccount, currentSession} = useSession();
  const {commonStyles} = useStyles();
  const serverUrl = currentSession?.serverUrl ?? '';

  // This is the first screen when setup resumes after creating its session; that step cannot be
  // undone from here, so there is nothing to go back to. The button stays, disabled.
  const canGoBack = navigation.canGoBack();

  // With nothing to go back to the header would drop its back button, so draw a disabled one.
  const getDisabledBackButton = useCallback(
    () => (
      <MaterialHeaderButtons style={commonStyles.headerLeftWrapper}>
        <HeaderBackButton onPress={() => navigation.goBack()} disabled={true} />
      </MaterialHeaderButtons>
    ),
    [commonStyles.headerLeftWrapper, navigation],
  );

  useEffect(() => {
    if (!canGoBack) {
      navigation.setOptions({headerLeft: getDisabledBackButton});
    }
  }, [canGoBack, navigation, getDisabledBackButton]);

  return (
    <AppView disablePreRegistrationWarning={true}>
      <ScrollingContentView isStack={true}>
        <PaddedContentView padTop={true}>
          {currentAccount ? (
            <SignedInAccountView account={currentAccount} serverUrl={serverUrl} />
          ) : (
            <AnonymousSessionView serverUrl={serverUrl} />
          )}
        </PaddedContentView>
        <PaddedContentView>
          <Text>You can sign in, sign out, or add another account at any time from the app settings.</Text>
        </PaddedContentView>
      </ScrollingContentView>
      <OobeButtonsView
        leftOnPress={() => navigation.goBack()}
        leftDisabled={!canGoBack}
        rightOnPress={() => openPath(AppPaths.oobePermissions())}
      />
    </AppView>
  );
};
