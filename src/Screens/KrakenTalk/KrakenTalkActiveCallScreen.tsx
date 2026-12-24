import type {StackScreenProps} from '@react-navigation/stack';
import React, {useEffect, useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {IconButton, Text} from 'react-native-paper';

import {AvatarImage} from '#src/Components/Images/AvatarImage';
import {AppView} from '#src/Components/Views/AppView';
import {CallState, useCall} from '#src/Context/Contexts/CallContext';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useLatestRef} from '#src/Hooks/Util/useLatestRef';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.krakenTalkActiveCallScreen>;

const formatCallDuration = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
};

export const KrakenTalkActiveCallScreen = (props: Props) => {
  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpPath={AppPaths.krakenTalkHelp()}>
        <DisabledFeatureScreen feature={SwiftarrFeature.phone}>
          <KrakenTalkActiveCallScreenInner {...props} />
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </LoggedInScreen>
  );
};

const KrakenTalkActiveCallScreenInner = ({navigation}: Props) => {
  const {
    currentCall,
    callFailureMessage,
    callState,
    callDuration,
    isMuted,
    isSpeakerOn,
    isMutePending,
    isSpeakerPending,
    toggleMute,
    toggleSpeaker,
    endCall,
  } = useCall();
  const {theme} = useAppTheme();
  const {setSnackbarPayload} = useSnackbar();
  // Tablets have no earpiece to switch from, so the speaker control has nothing to do.
  const {isTabletDevice} = useFormFactor();
  const endedByUserRef = useRef(false);
  const [isEnding, setIsEnding] = useState(false);
  const remoteUsernameRef = useRef<string | undefined>(undefined);
  // A ref, so that a reason arriving late does not run the effect below, and go back, a second time.
  const callFailureMessageRef = useLatestRef(callFailureMessage);

  useEffect(() => {
    if (currentCall?.remoteUser.username) {
      remoteUsernameRef.current = currentCall.remoteUser.username;
    }
  }, [currentCall?.remoteUser.username]);

  useEffect(() => {
    if (callState === CallState.ENDED || !currentCall) {
      // A failed call's reason is already in the snackbar.
      if (!endedByUserRef.current && remoteUsernameRef.current && !callFailureMessageRef.current) {
        setSnackbarPayload({message: `Call with ${remoteUsernameRef.current} ended.`});
      }
      if (navigation.canGoBack()) {
        navigation.goBack();
      }
    }
  }, [callState, currentCall, navigation, setSnackbarPayload, callFailureMessageRef]);

  const handleEndCall = async () => {
    endedByUserRef.current = true;
    // Disabled for the rest of the screen's life: the call is over once hang-up starts.
    setIsEnding(true);
    await endCall();
  };

  if (!currentCall) {
    return null;
  }

  const isConnecting = callState === CallState.INITIATING || callState === CallState.CONNECTING;

  return (
    <AppView>
      <View style={styles.container}>
        <View style={styles.userSection}>
          <View style={styles.avatarContainer}>
            <AvatarImage userHeader={currentCall.remoteUser} />
          </View>

          <Text variant={'headlineMedium'} style={styles.username}>
            {currentCall.remoteUser.username}
          </Text>

          <Text variant={'titleMedium'} style={styles.duration} testID={'krakenTalkCallStatus-text'}>
            {isConnecting ? 'Connecting...' : formatCallDuration(callDuration)}
          </Text>
        </View>

        <View style={styles.controlsSection}>
          <View style={styles.controlRow}>
            <View style={styles.controlItem}>
              <IconButton
                icon={isMuted ? 'microphone-off' : 'microphone'}
                size={48}
                mode={'contained'}
                selected={isMuted}
                containerColor={isMuted ? theme.colors.errorContainer : undefined}
                iconColor={isMuted ? theme.colors.onErrorContainer : undefined}
                onPress={toggleMute}
                testID={'krakenTalkMute-button'}
                disabled={isMutePending}
              />
              <Text variant={'labelSmall'} style={styles.controlLabel}>
                {isMuted ? 'Muted' : 'Mute'}
              </Text>
            </View>

            <View style={styles.controlItem}>
              <IconButton
                icon={isSpeakerOn ? 'volume-high' : 'volume-medium'}
                size={48}
                mode={'contained'}
                selected={isSpeakerOn}
                onPress={toggleSpeaker}
                testID={'krakenTalkSpeaker-button'}
                disabled={isSpeakerPending || isTabletDevice}
              />
              <Text variant={'labelSmall'} style={styles.controlLabel}>
                Speaker
              </Text>
            </View>
          </View>

          <View style={styles.endCallContainer}>
            <IconButton
              icon={'phone-hangup'}
              size={64}
              mode={'contained'}
              containerColor={theme.colors.error}
              iconColor={theme.colors.onError}
              onPress={handleEndCall}
              testID={'krakenTalkHangUp-button'}
              disabled={isEnding}
            />
          </View>
        </View>
      </View>
    </AppView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 32,
  },
  userSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarContainer: {
    marginBottom: 24,
  },
  username: {
    marginBottom: 8,
    textAlign: 'center',
  },
  duration: {
    textAlign: 'center',
    opacity: 0.7,
  },
  controlsSection: {
    alignItems: 'center',
    gap: 32,
  },
  controlRow: {
    flexDirection: 'row',
    gap: 48,
  },
  controlItem: {
    alignItems: 'center',
    gap: 8,
  },
  controlLabel: {
    opacity: 0.7,
  },
  endCallContainer: {
    alignItems: 'center',
  },
});
