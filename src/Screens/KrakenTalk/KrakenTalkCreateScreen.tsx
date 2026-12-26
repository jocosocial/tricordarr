import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useRef} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppView} from '#src/Components/Views/AppView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {CallState, useCall} from '#src/Context/Contexts/CallContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useLeaveCallScreen} from '#src/Hooks/Call/useLeaveCallScreen';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {createLogger} from '#src/Libraries/Logger';
import type {RootStackComponents, RootStackParamList} from '#src/Navigation/Stacks/Root/RootStackComponents';
import {useUsersHeaderQuery} from '#src/Queries/Users/UsersQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {UserHeader} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<RootStackParamList, typeof RootStackComponents.krakenTalkCreateScreen>;

const logger = createLogger('KrakenTalkCreateScreen.tsx');

/**
 * Places a call to `initialUserID` at once and hands off to the active call screen. There is no user
 * picker: calls start from places that already show a known user, such as a profile or a user list
 * swipe. The user's header is resolved from the cache the caller seeded.
 */
export const KrakenTalkCreateScreen = (props: Props) => {
  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpPath={AppPaths.krakenTalkHelp()}>
        <DisabledFeatureScreen feature={SwiftarrFeature.phone}>
          <KrakenTalkCreateLoader {...props} />
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </LoggedInScreen>
  );
};

/**
 * Resolves `initialUserID` to a header, holding the screen until it loads.
 */
const KrakenTalkCreateLoader = (props: Props) => {
  const {data, error, refetch} = useUsersHeaderQuery(props.route.params.initialUserID);
  return (
    <LoadGateView data={data} error={error} refetch={refetch} errorMessage={'Unable to load this user.'}>
      {header => <KrakenTalkCreateScreenInner {...props} initialUserHeader={header} />}
    </LoadGateView>
  );
};

/**
 * Starts the call, then replaces itself with the active call screen. Goes back instead when the call
 * could not be placed, such as when the microphone permission was refused.
 */
const KrakenTalkCreateScreenInner = ({navigation, initialUserHeader}: Props & {initialUserHeader: UserHeader}) => {
  const openPath = useOpenPath();
  const leaveCallScreen = useLeaveCallScreen();
  const {initiateCall, currentCall, callState} = useCall();
  const initialCallMadeRef = useRef(false);
  const pushedCallIDRef = useRef<string | null>(null);

  // initiateCall changes reference when call state changes, so the ref guard keeps the effect from
  // placing the call again on every dependency change.
  useEffect(() => {
    if (initialCallMadeRef.current) {
      return;
    }
    initialCallMadeRef.current = true;
    initiateCall(initialUserHeader)
      .then(placed => {
        if (!placed) {
          leaveCallScreen();
        }
      })
      .catch(error => logger.error('Failed to initiate call:', error));
  }, [initialUserHeader, initiateCall, leaveCallScreen]);

  // Reset pushed ref when call ends so next call can push
  useEffect(() => {
    if (!currentCall) {
      pushedCallIDRef.current = null;
    }
  }, [currentCall]);

  // Navigate to ActiveCallScreen when call is initiated (once per call to avoid double push). A
  // replace, so back returns to where the call was started from.
  useEffect(() => {
    if (
      currentCall &&
      (callState === CallState.INITIATING || callState === CallState.CONNECTING || callState === CallState.ACTIVE)
    ) {
      if (pushedCallIDRef.current === currentCall.callID) {
        return;
      }
      pushedCallIDRef.current = currentCall.callID;
      openPath(AppPaths.krakenTalkActiveCall({callID: currentCall.callID}), {mode: 'replace'});
    }
  }, [currentCall, callState, openPath]);

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.krakenTalkHelp())} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  return <AppView />;
};
