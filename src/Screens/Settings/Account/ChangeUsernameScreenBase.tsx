import type {FormikHelpers} from 'formik';
import React, {type PropsWithChildren, useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Text} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {ChangeUsernameForm} from '#src/Components/Forms/User/ChangeUsernameForm';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {ChangeUsernameFormValues} from '#src/Types/FormValues';

interface ChangeUsernameScreenBaseProps extends PropsWithChildren {
  currentUsername: string;
  onSubmit: (values: ChangeUsernameFormValues, helpers: FormikHelpers<ChangeUsernameFormValues>) => void;
  /** The path of the help screen (`AppPaths`) the Help button opens. */
  helpPath?: string;
}

/**
 * Shared layout for changing a username: current user and server, extra copy, then the form.
 */
export const ChangeUsernameScreenBase = ({
  currentUsername,
  onSubmit,
  helpPath,
  children,
}: ChangeUsernameScreenBaseProps) => {
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const {serverUrl} = useSwiftarrQueryClient();

  const getNavButtons = useCallback(() => {
    if (helpPath === undefined) {
      return undefined;
    }
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(helpPath)} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [helpPath, openPath]);

  useEffect(() => {
    if (helpPath === undefined) {
      return;
    }
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, helpPath, navigation]);

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <PaddedContentView padTop={true}>
          <Text>
            Changing username for user {currentUsername} on server {serverUrl}.
          </Text>
        </PaddedContentView>
        {children}
        <ChangeUsernameForm onSubmit={onSubmit} initialValues={{username: currentUsername}} />
      </ScrollingContentView>
    </AppView>
  );
};
