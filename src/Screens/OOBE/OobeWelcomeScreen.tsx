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
import {useOobe} from '#src/Context/Contexts/OobeContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useSecretTrigger} from '#src/Hooks/UI/useSecretTrigger';
import {AppConstants} from '#src/Libraries/AppConstants';
import {AppPaths} from '#src/Libraries/AppPaths';
import {createLogger} from '#src/Libraries/Logger';

// @ts-ignore
import tricordarr from '#assets/PlayStore/tricordarr.jpg';

const logger = createLogger('OobeWelcomeScreen.tsx');

/**
 * First screen of first-run setup. No session exists yet; the account step creates it.
 */
export const OobeWelcomeScreen = () => {
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const {currentSession, switchToServer} = useSession();
  const {oobeFinish} = useOobe();
  const {fromAsset} = useAppImage();

  const styles = StyleSheet.create({
    text: commonStyles.textCenter,
    image: commonStyles.roundedBorderLarge,
  });

  const onPress = () => {
    openPath(AppPaths.oobeLocation());
  };

  // Secret escape hatch, formerly a tap-the-header-title secret (via SecretHeaderTitle) on
  // OobeServerScreen. Relocated here onto the version/build text, via the same hook, since
  // this screen no longer has a header to hang it on. Its own tap count is independent of
  // versionTapCount below, so the two secrets never interfere with each other.
  const {onPress: onVersionPress} = useSecretTrigger({
    onTrigger: () => {
      oobeFinish();
      // Skipping setup still needs a session to land in. Creating one remounts the navigators,
      // which then start in the app because setup is now complete.
      if (!currentSession) {
        switchToServer(AppConstants.serverUrl).catch(error => logger.error('Failed to create session:', error));
        return;
      }
      openPath(AppPaths.home(), {mode: 'replace'});
    },
  });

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
      </ScrollingContentView>
      <OobeButtonsView rightOnPress={onPress} />
    </AppView>
  );
};
