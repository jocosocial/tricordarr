import React from 'react';
import {Pressable, StyleSheet} from 'react-native';
import DeviceInfo from 'react-native-device-info';
import {Text} from 'react-native-paper';

import {AppImage} from '#src/Components/Images/AppImage';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {OobeButtonsView} from '#src/Components/Views/OobeButtonsView';
import {useAppImage} from '#src/Context/Contexts/AppImageContext';
import {useIsOobeFramed} from '#src/Context/Contexts/OobeFrameContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useSkipSetupTrigger} from '#src/Hooks/Onboarding/useSkipSetupTrigger';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

// @ts-ignore
import tricordarr from '#assets/PlayStore/tricordarr.jpg';

/**
 * First screen of first-run setup. No session exists yet; the account step creates it.
 */
export const OobeWelcomeScreen = () => {
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const {fromAsset} = useAppImage();
  // A tablet's setup frame shows the artwork and the version beside this, so they are left out here.
  const framed = useIsOobeFramed();

  const styles = StyleSheet.create({
    text: commonStyles.textCenter,
    image: commonStyles.roundedBorderLarge,
  });

  const onPress = () => {
    openPath(AppPaths.oobeLocation());
  };

  // Secret escape hatch on the version/build text (see useSkipSetupTrigger). Its own tap count is independent of
  // any other secret, so they never interfere with each other.
  const {onPress: onVersionPress} = useSkipSetupTrigger(openPath);

  // Pre-registration mode is not set from this screen. It is the chosen server's own
  // ClientSettingsData.enablePreregistration, recorded on its ServerProfile once a session on it
  // loads, rather than which button the user tapped here.

  // Un/Semi came from Drew in https://www.youtube.com/watch?v=BLFllFtPD8k
  return (
    <AppView disablePreRegistrationWarning={true}>
      <ScrollingContentView isStack={false}>
        <PaddedContentView>
          <Text style={styles.text} variant={'displayLarge'}>
            Welcome to Twitarr!
          </Text>
        </PaddedContentView>
        <PaddedContentView>
          <Text style={styles.text}>The un/semi-official on-board social media platform of the JoCo Cruise.</Text>
        </PaddedContentView>
        {!framed && (
          <>
            <PaddedContentView>
              <AppImage
                mode={'scaledimage'}
                image={fromAsset(tricordarr, 'tricordarr.jpg')}
                style={styles.image}
                disableTouch={true}
              />
            </PaddedContentView>
            <PaddedContentView>
              <Pressable onPress={onVersionPress}>
                <Text style={styles.text} variant={'labelLarge'}>
                  Version {DeviceInfo.getVersion()} (Build {DeviceInfo.getBuildNumber()}){'\n'}
                  {__DEV__ ? 'Development Mode' : undefined}
                </Text>
              </Pressable>
            </PaddedContentView>
          </>
        )}
      </ScrollingContentView>
      <OobeButtonsView rightOnPress={onPress} />
    </AppView>
  );
};
