import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Text} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppImage} from '#src/Components/Images/AppImage';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useAppImage} from '#src/Context/Contexts/AppImageContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

// @ts-ignore
import preregistration from '#assets/preregistration.jpg';

interface PreRegistrationViewProps {
  /** The path of the help screen (`AppPaths`) that the header's Help button opens. */
  helpPath?: string;
}

export const PreRegistrationView = ({helpPath = AppPaths.preRegistrationHelp()}: PreRegistrationViewProps) => {
  const commonNavigation = useCommonStack();
  const openPath = useOpenPath();
  const {fromAsset} = useAppImage();

  /**
   * You can pass a custom help screen to help the user maintain context.
   */
  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(helpPath)} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath, helpPath]);

  useEffect(() => {
    commonNavigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, commonNavigation]);

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <PaddedContentView padTop={true}>
          {/* <OobePreRegistrationCompleteCard /> */}
          <AppImage image={fromAsset(preregistration, 'preregistration.jpg')} mode={'cardcover'} />
        </PaddedContentView>
        <PaddedContentView>
          <Text>
            Parts of Twitarr aren't available until we're physically on the ship. You can come back to this app in
            pre-registration mode until the cruise starts.
          </Text>
        </PaddedContentView>
        <PaddedContentView>
          <Text>
            In the mean time, you can view the help chapter for this feature by tapping the help icon in the top right
            of this screen. Or pack.
          </Text>
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};
