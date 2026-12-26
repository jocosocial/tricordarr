import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Button, Text} from 'react-native-paper';

import {AvatarImage} from '#src/Components/Images/AvatarImage';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {CallState, useCall} from '#src/Context/Contexts/CallContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useLeaveCallScreen} from '#src/Hooks/Call/useLeaveCallScreen';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {RootStackComponents, RootStackParamList} from '#src/Navigation/Stacks/Root/RootStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

type Props = StackScreenProps<RootStackParamList, typeof RootStackComponents.krakenTalkReceiveScreen>;

export const KrakenTalkReceiveScreen = (props: Props) => {
  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpPath={AppPaths.krakenTalkHelp()}>
        <DisabledFeatureScreen feature={SwiftarrFeature.phone}>
          <KrakenTalkReceiveScreenInner {...props} />
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </LoggedInScreen>
  );
};

const KrakenTalkReceiveScreenInner = ({route}: Props) => {
  const openPath = useOpenPath();
  const leaveCallScreen = useLeaveCallScreen();
  const {answerCall, declineCall, receiveCall, callState, currentCall} = useCall();
  const {theme} = useAppTheme();
  // Set once Answer or Decline is pressed (or auto-answer fires), so neither can run twice and the
  // screen does not also leave on its own when this device's choice ends the ringing.
  const respondedRef = useRef(false);
  const [responding, setResponding] = useState(false);
  // Whether this call has reached RINGING here. The call state on mount is still left over from
  // before receiveCall() runs (IDLE, or ENDED from a previous call), which must not close the screen.
  const hasRungRef = useRef(false);
  const isThisCall = currentCall?.callID.toLowerCase() === route.params.callID.toLowerCase();

  useEffect(() => {
    receiveCall(
      route.params.callID,
      {
        userID: route.params.callerUserID,
        username: route.params.callerUsername,
      },
      {useCallKit: false},
    );
  }, [route.params.callID, route.params.callerUserID, route.params.callerUsername, receiveCall]);

  const onAnswer = useCallback(async () => {
    if (respondedRef.current) {
      return;
    }
    respondedRef.current = true;
    setResponding(true);
    const answered = await answerCall(route.params.callID);
    if (!answered) {
      // Left ringing (the microphone was refused), so Answer or Decline can be pressed again.
      respondedRef.current = false;
      setResponding(false);
      return;
    }
    // This is a replace instead of a push because we want to remove this screen
    // from the stack and never go back.
    openPath(AppPaths.krakenTalkActiveCall({callID: route.params.callID}), {mode: 'replace'});
  }, [answerCall, route.params.callID, openPath]);

  const onDecline = useCallback(async () => {
    if (respondedRef.current) {
      return;
    }
    respondedRef.current = true;
    setResponding(true);
    await declineCall(route.params.callID);
    leaveCallScreen();
  }, [declineCall, route.params.callID, leaveCallScreen]);

  // Leave when the call stops ringing for any reason other than a choice made here: the caller hung
  // up, it was declined or answered on another device, or declined from the notification. Without
  // this the screen stayed on "Incoming Call..." for a call that no longer exists.
  useEffect(() => {
    if (callState === CallState.RINGING && isThisCall) {
      hasRungRef.current = true;
      return;
    }
    if (!hasRungRef.current || respondedRef.current) {
      return;
    }
    if (callState === CallState.ENDED || callState === CallState.IDLE) {
      leaveCallScreen();
    }
  }, [callState, isThisCall, leaveCallScreen]);

  // The Answer button on the Android notification opens this screen with autoAnswer, so that one
  // tap answers. It waits for RINGING, when receiveCall() has set up the call answerCall() needs.
  const autoAnswer = route.params.autoAnswer === true;
  useEffect(() => {
    if (autoAnswer && callState === CallState.RINGING && isThisCall) {
      void onAnswer();
    }
  }, [autoAnswer, callState, isThisCall, onAnswer]);

  return (
    <AppView>
      <ScrollingContentView isStack={false}>
        <PaddedContentView padSides={false}>
          <View style={styles.container}>
            <View style={styles.avatarContainer}>
              <AvatarImage
                userHeader={{
                  userID: route.params.callerUserID,
                  username: route.params.callerUsername,
                }}
              />
            </View>

            <Text variant={'headlineMedium'} style={styles.username}>
              {route.params.callerUsername}
            </Text>

            <Text variant={'titleMedium'} style={styles.callStatus} testID={'krakenTalkIncomingStatus-text'}>
              Incoming Call...
            </Text>

            <View style={styles.buttonContainer}>
              <Button
                mode={'contained'}
                onPress={onDecline}
                testID={'krakenTalkDecline-button'}
                disabled={responding}
                buttonColor={theme.colors.error}
                icon={'phone-hangup'}
                style={styles.button}
                contentStyle={styles.buttonContent}>
                Decline
              </Button>

              <Button
                mode={'contained'}
                onPress={onAnswer}
                testID={'krakenTalkAnswer-button'}
                disabled={responding}
                buttonColor={theme.colors.twitarrPositiveButton}
                icon={'phone'}
                style={styles.button}
                contentStyle={styles.buttonContent}>
                Answer
              </Button>
            </View>
          </View>
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  avatarContainer: {
    marginBottom: 24,
  },
  username: {
    marginBottom: 8,
    textAlign: 'center',
  },
  callStatus: {
    marginBottom: 48,
    textAlign: 'center',
    opacity: 0.7,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 16,
    paddingHorizontal: 32,
  },
  button: {
    flex: 1,
  },
  buttonContent: {
    paddingVertical: 8,
  },
});
