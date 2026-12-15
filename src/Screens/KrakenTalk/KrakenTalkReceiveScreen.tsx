import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';
import {StyleSheet, View} from 'react-native';
import {Button, Text} from 'react-native-paper';

import {AvatarImage} from '#src/Components/Images/AvatarImage';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useCall} from '#src/Context/Contexts/CallContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {ChatStackParamList, ChatStackScreenComponents} from '#src/Navigation/Stacks/Chat/ChatStackComponents';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

type Props = StackScreenProps<ChatStackParamList, typeof ChatStackScreenComponents.krakenTalkReceiveScreen>;

export const KrakenTalkReceiveScreen = (props: Props) => {
  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpScreen={CommonStackComponents.krakenTalkHelpScreen}>
        <DisabledFeatureScreen feature={SwiftarrFeature.phone}>
          <KrakenTalkReceiveScreenInner {...props} />
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </LoggedInScreen>
  );
};

const KrakenTalkReceiveScreenInner = ({route, navigation}: Props) => {
  const openPath = useOpenPath();
  const {answerCall, declineCall, receiveCall} = useCall();
  const {theme} = useAppTheme();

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
    await answerCall(route.params.callID);
    // This is a replace instead of a push because we want to remove this screen
    // from the stack and never go back.
    openPath(AppPaths.krakenTalkActiveCall({callID: route.params.callID}), {mode: 'replace'});
  }, [answerCall, route.params.callID, openPath]);

  const onDecline = useCallback(async () => {
    await declineCall(route.params.callID);
    navigation.goBack();
  }, [declineCall, route.params.callID, navigation]);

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

            <Text variant={'titleMedium'} style={styles.callStatus}>
              Incoming Call...
            </Text>

            <View style={styles.buttonContainer}>
              <Button
                mode={'contained'}
                onPress={onDecline}
                buttonColor={theme.colors.error}
                icon={'phone-hangup'}
                style={styles.button}
                contentStyle={styles.buttonContent}>
                Decline
              </Button>

              <Button
                mode={'contained'}
                onPress={onAnswer}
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
