import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useMemo, useRef} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {UserMatchSearchBar} from '#src/Components/Search/UserSearchBar/UserMatchSearchBar';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {CallState, useCall} from '#src/Context/Contexts/CallContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {createLogger} from '#src/Libraries/Logger';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUsersHeaderQuery} from '#src/Queries/Users/UsersQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {UserHeader} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.krakenTalkCreateScreen>;

const logger = createLogger('KrakenTalkCreateScreen.tsx');

/**
 * Picks someone to call, or calls `initialUserID` at once. The user's header is resolved from the cache the caller
 * seeded.
 */
export const KrakenTalkCreateScreen = (props: Props) => {
  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpScreen={CommonStackComponents.krakenTalkHelpScreen}>
        <DisabledFeatureScreen feature={SwiftarrFeature.phone}>
          <KrakenTalkCreateLoader {...props} />
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </LoggedInScreen>
  );
};

/**
 * Resolves `initialUserID` to a header, holding the screen until it loads. Without one, renders at once.
 */
const KrakenTalkCreateLoader = (props: Props) => {
  const initialUserID = props.route.params?.initialUserID;
  const {data, error, refetch} = useUsersHeaderQuery(initialUserID);
  if (initialUserID === undefined) {
    return <KrakenTalkCreateScreenInner {...props} initialUserHeader={undefined} />;
  }
  return (
    <LoadGateView data={data} error={error} refetch={refetch} errorMessage={'Unable to load this user.'}>
      {header => <KrakenTalkCreateScreenInner {...props} initialUserHeader={header} />}
    </LoadGateView>
  );
};

const KrakenTalkCreateScreenInner = ({
  navigation,
  initialUserHeader,
}: Props & {initialUserHeader: UserHeader | undefined}) => {
  const openPath = useOpenPath();
  const {initiateCall, currentCall, callState} = useCall();
  const initiatingRef = useRef(false);
  const initialCallMadeRef = useRef(false);
  const pushedCallIDRef = useRef<string | null>(null);

  const excludeHeaders = useMemo((): UserHeader[] => {
    const headers: UserHeader[] = [];
    if (initialUserHeader) {
      headers.push(initialUserHeader);
    }
    if (currentCall?.remoteUser) {
      const alreadyIncluded = headers.some(h => h.userID === currentCall.remoteUser.userID);
      if (!alreadyIncluded) {
        headers.push(currentCall.remoteUser);
      }
    }
    return headers;
  }, [initialUserHeader, currentCall?.remoteUser]);

  const handleInitiateCall = useCallback(
    async (userHeader: UserHeader) => {
      if (initiatingRef.current) {
        return;
      }
      initiatingRef.current = true;
      try {
        await initiateCall(userHeader);
      } catch (error) {
        logger.error('Failed to initiate call:', error);
      } finally {
        initiatingRef.current = false;
      }
    },
    [initiateCall],
  );

  // If initialUserHeader is provided, initiate call immediately (once only).
  // handleInitiateCall changes reference when call state changes, so the ref
  // guard prevents the effect from re-initiating on every dependency change.
  useEffect(() => {
    if (initialUserHeader && !initialCallMadeRef.current) {
      initialCallMadeRef.current = true;
      void handleInitiateCall(initialUserHeader);
    }
  }, [initialUserHeader, handleInitiateCall]);

  // Reset pushed ref when call ends so next call can push
  useEffect(() => {
    if (!currentCall) {
      pushedCallIDRef.current = null;
    }
  }, [currentCall]);

  // Navigate to ActiveCallScreen when call is initiated (once per call to avoid double push).
  // When initialUserHeader is set (e.g. from users list swipe), replace so back returns to list.
  useEffect(() => {
    if (
      currentCall &&
      (callState === CallState.INITIATING || callState === CallState.CONNECTING || callState === CallState.ACTIVE)
    ) {
      if (pushedCallIDRef.current === currentCall.callID) {
        return;
      }
      pushedCallIDRef.current = currentCall.callID;
      const params = {callID: currentCall.callID};
      /**
       * I like the effect of push when coming from the new call screen more but we
       * need replace for coming from list screens where we silently pass through
       * this screen.
       */
      if (initialUserHeader) {
        navigation.replace(CommonStackComponents.krakenTalkActiveCallScreen, params);
      } else {
        navigation.push(CommonStackComponents.krakenTalkActiveCallScreen, params);
      }
    }
  }, [currentCall, callState, navigation, initialUserHeader]);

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

  return (
    <AppView>
      <ScrollingContentView>
        <PaddedContentView>
          <UserMatchSearchBar
            testID={'krakenTalkCreateUser-input'}
            excludeHeaders={excludeHeaders}
            label={'Search for a user to call'}
            onPress={handleInitiateCall}
            // clearOnPress is false so that the user can come back to this screen and still have
            // the search query. This is useful in error conditions when the call fails pretty
            // quickly
            clearOnPress={false}
            excludeSelf={true}
          />
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};
