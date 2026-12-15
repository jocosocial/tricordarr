import {useIsFocused} from '@react-navigation/native';
import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {HeaderEditButton} from '#src/Components/Buttons/HeaderButtons/HeaderEditButton';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {LfgScreenActionsMenu} from '#src/Components/Menus/LFG/LfgScreenActionsMenu';
import {NavHeaderTitle} from '#src/Components/Text/NavHeaderTitle';
import {PreRegistrationView} from '#src/Components/Views/Static/PreRegistrationView';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSocket} from '#src/Context/Contexts/SocketContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {SocketNotificationDataHelpers} from '#src/Helpers/Structs/SocketStructsHelpers';
import {useFezData} from '#src/Hooks/Fez/useFezData';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {AppPaths} from '#src/Libraries/AppPaths';
import {isHttpNotFoundError} from '#src/Libraries/Network/Retry';
import {parseSocketMessage} from '#src/Libraries/Network/Websockets';
import {FezIDParamsSchema} from '#src/Navigation/RouteParams/LfgRouteParams';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {RouteParamsScreen} from '#src/Screens/Checkpoint/RouteParamsScreen';
import {ScheduleItemScreenBase} from '#src/Screens/Schedule/ScheduleItemScreenBase';
import type {FezData} from '#src/Structs/ControllerStructs';
import {NotificationTypeData, SocketNotificationDataSchema} from '#src/Structs/SocketStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.lfgScreen>;

/**
 * An LFG and its details. Wraps the details in the route-params gate.
 */
export const LfgScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpScreen={CommonStackComponents.lfgHelpScreen} allowed={true}>
      <RouteParamsScreen schema={FezIDParamsSchema} urlPath={`/lfg/${props.route.params.fezID}`}>
        <DisabledFeatureScreen feature={SwiftarrFeature.friendlyfez} urlPath={`/lfg/${props.route.params.fezID}`}>
          <LfgScreenInner {...props} />
        </DisabledFeatureScreen>
      </RouteParamsScreen>
    </PreRegistrationScreen>
  );
};

/**
 * LFG detail content. In pre-registration mode Swiftarr returns a 404 for any LFG the user doesn't
 * own, so that shows the PreRegistrationView rather than waiting forever on data that won't come.
 */
const LfgScreenInner = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const params = useRouteParamsValue(FezIDParamsSchema);
  const {fezData, error, isOwner, isParticipant, isWaitlist, refetch, initialReadCount, resetInitialReadCount} =
    useFezData({
      fezID: params.fezID,
    });
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const [lfg, setLfg] = useState<FezData>();
  const {notificationSocket} = useSocket();
  const isFocused = useIsFocused();
  const wasFocusedRef = useRef(isFocused);

  useEffect(() => {
    if (isFocused && !wasFocusedRef.current) {
      resetInitialReadCount();
    }
    wasFocusedRef.current = isFocused;
  }, [isFocused, resetInitialReadCount]);
  const {hasModerator} = usePrivilege();
  const {preRegistrationMode} = usePreRegistration();
  // Chat and participation aren't available to pre-registration users.
  const showChat = !preRegistrationMode && (hasModerator || isParticipant || isWaitlist);
  const showPreRegistrationView = preRegistrationMode && !lfg && isHttpNotFoundError(error);

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons left>
          {lfg && showChat && (
            <Item
              title={'Chat'}
              iconName={AppIcons.chat}
              onPress={() =>
                openPath(AppPaths.fezChat(lfg.fezID, lfg.fezType, {initialReadCount}), {mode: 'popToOrPush'})
              }
            />
          )}
          {lfg && isOwner && (
            <HeaderEditButton iconName={AppIcons.edit} onPress={() => openPath(AppPaths.lfgEdit(lfg.fezID))} />
          )}
          {lfg && <LfgScreenActionsMenu fezData={lfg} />}
        </MaterialHeaderButtons>
      </View>
    );
  }, [lfg, openPath, showChat, isOwner, initialReadCount]);

  const getHeaderTitle = useCallback(() => {
    const onPress = () => openPath(AppPaths.lfgParticipation(params.fezID));
    if (lfg) {
      return <NavHeaderTitle title={'Looking For Group'} onPress={preRegistrationMode ? undefined : onPress} />;
    }
  }, [lfg, openPath, params.fezID, preRegistrationMode]);

  useEffect(() => {
    navigation.setOptions({
      // PreRegistrationView sets its own help button, and child effects run before this one.
      ...(showPreRegistrationView ? undefined : {headerRight: getNavButtons}),
      headerTitle: getHeaderTitle,
    });
  }, [getNavButtons, lfg, navigation, getHeaderTitle, showPreRegistrationView]);

  useEffect(() => {
    if (fezData) {
      setLfg(fezData);
    }
  }, [fezData, setLfg]);

  const notificationHandler = useCallback(
    (event: WebSocketMessageEvent) => {
      const socketMessage = parseSocketMessage(event.data, SocketNotificationDataSchema);
      if (!socketMessage) {
        return;
      }
      if (SocketNotificationDataHelpers.getType(socketMessage) === NotificationTypeData.fezUnreadMsg) {
        if (lfg && lfg.members && lfg.fezID === socketMessage.contentID) {
          setLfg({
            ...lfg,
            members: {
              ...lfg.members,
              postCount: lfg.members.postCount + 1,
            },
          });
        }
      }
    },
    [lfg, setLfg],
  );

  useEffect(() => {
    if (notificationSocket && isFocused) {
      notificationSocket.addEventListener('message', notificationHandler);
    } else if (notificationSocket && !isFocused) {
      notificationSocket.removeEventListener('message', notificationHandler);
    }
    return () => {
      if (notificationSocket) {
        notificationSocket.removeEventListener('message', notificationHandler);
      }
    };
  }, [isFocused, notificationHandler, notificationSocket]);

  if (showPreRegistrationView) {
    return <PreRegistrationView helpScreen={CommonStackComponents.lfgHelpScreen} />;
  }

  return (
    <ScheduleItemScreenBase
      refreshing={refreshing}
      onRefresh={onRefresh}
      eventData={lfg}
      showLfgChat={showChat}
      initialReadCount={initialReadCount}
    />
  );
};
