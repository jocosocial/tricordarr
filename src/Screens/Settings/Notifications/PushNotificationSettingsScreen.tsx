import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {type ScrollViewInstance, View, type ViewInstance} from 'react-native';
import {DataTable, Text} from 'react-native-paper';
import {requestNotifications, RESULTS} from 'react-native-permissions';
import Animated from 'react-native-reanimated';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppSegmentedButtons} from '#src/Components/Buttons/SegmentedButtons/AppSegmentedButtons';
import {SwitchRow} from '#src/Components/Forms/Fields/SwitchRow';
import {FormSection} from '#src/Components/Forms/FormSection';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {usePermissions} from '#src/Context/Contexts/PermissionsContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useAccountNotifications} from '#src/Hooks/Account/useAccountNotifications';
import {useHighlightAnimation} from '#src/Hooks/UI/useHighlightAnimation';
import type {PushNotificationConfig} from '#src/Libraries/AppConfig';
import {createLogger} from '#src/Libraries/Logger';
import {contentNotificationCategories, contentNotificationSections} from '#src/Libraries/Notifications/Content';
import {startPushProvider} from '#src/Libraries/Notifications/Push';
import type {
  SettingsStackParamList,
  SettingsStackScreenComponents,
} from '#src/Navigation/Stacks/Settings/SettingsStackComponents';
import type {SegmentedButtonType} from '#src/Types';

const logger = createLogger('PushNotificationSettingsScreen.tsx');

export type Props = StackScreenProps<
  SettingsStackParamList,
  typeof SettingsStackScreenComponents.pushNotificationSettingsScreen
>;

export const PushNotificationSettingsScreen = ({route, navigation}: Props) => {
  const {appConfig, updateAppConfig} = useConfig();
  const {notifications, canEdit, isPushEnabled, togglePush, updateAccountNotifications} = useAccountNotifications();
  const {
    hasNotificationPermission,
    setNotificationPermissionStatus,
    notificationPermissionStatus,
    setHasNotificationPermission,
  } = usePermissions();
  const {theme} = useAppTheme();
  const [muteDuration] = useState(0);
  const muteNotificationsUntil = notifications?.muteNotificationsUntil;
  const muteNotifications = useMemo(
    () => (muteNotificationsUntil ? new Date(muteNotificationsUntil) : undefined),
    [muteNotificationsUntil],
  );
  const [markReadCancelPush, setMarkReadCancelPush] = useState(appConfig.markReadCancelPush);
  const scrollViewRef = useRef<ScrollViewInstance>(null);
  const scrollContentRef = useRef<ViewInstance | null>(null);
  const categoryRefs = useRef<Record<string, ViewInstance | null>>({});
  const [highlightedCategory, setHighlightedCategory] = useState<string | null>(null);
  const notificationType = route.params?.notificationType;
  const hasScrolledToCategory = useRef(false);

  const [hasTransitionEnded, setHasTransitionEnded] = useState(false);

  // Stable, so that a re-render does not restart the pulse below.
  const clearHighlight = useCallback(() => setHighlightedCategory(null), []);
  const {triggerPulseAnimation, pulseAnimatedStyle} = useHighlightAnimation({onComplete: clearHighlight});

  // The stack reports this for every screen it opens, animated or not.
  useEffect(() => navigation.addListener('transitionEnd', () => setHasTransitionEnded(true)), [navigation]);

  // Pulse once the category is in view and the screen has stopped moving, so the user sees it.
  useEffect(() => {
    if (highlightedCategory && hasTransitionEnded) {
      triggerPulseAnimation();
    }
  }, [highlightedCategory, hasTransitionEnded, triggerPulseAnimation]);

  const muteButtons: SegmentedButtonType[] = [
    {value: '5', label: '5m'},
    {value: '10', label: '10m'},
    {value: '15', label: '15m'},
    {value: '30', label: '30m'},
    {value: '60', label: '1h'},
  ];

  const toggleMuteDuration = (value: string) => {
    updateAccountNotifications({muteNotificationsUntil: new Date().getTime() + Number(value) * 60 * 1000});
  };

  const resumeNotifications = () => {
    updateAccountNotifications({muteNotificationsUntil: undefined});
  };

  const setAllValue = (value: boolean) => {
    const pushNotifications: Partial<PushNotificationConfig> = {};
    Object.values(contentNotificationCategories).forEach(c => {
      if (!c.disabled) {
        pushNotifications[c.configKey] = value;
      }
    });
    updateAccountNotifications({pushNotifications});
  };

  const handleEnable = () => {
    requestNotifications([])
      .then(({status}) => {
        setNotificationPermissionStatus(status);
        setHasNotificationPermission(status === RESULTS.GRANTED);
        if (status === RESULTS.GRANTED) {
          return startPushProvider();
        }
      })
      .catch(error => logger.error('Failed to enable push notifications', error));
  };

  const toggleMarkReadCancelPush = () => {
    const newValue = !markReadCancelPush;
    updateAppConfig({
      markReadCancelPush: newValue,
    });
    setMarkReadCancelPush(newValue);
  };

  useEffect(() => {
    if (muteNotificationsUntil && Date.now() >= muteNotificationsUntil) {
      logger.debug('muteNotifications expired, clearing');
      updateAccountNotifications({muteNotificationsUntil: undefined});
    }
  }, [muteNotificationsUntil, updateAccountNotifications]);

  // Auto-scroll to and highlight notification type when opened from notification
  const handleContentLayout = () => {
    if (!notificationType || !scrollViewRef.current || !scrollContentRef.current || hasScrolledToCategory.current) {
      return;
    }

    const categoryRef = categoryRefs.current[notificationType];
    if (categoryRef && scrollViewRef.current && scrollContentRef.current) {
      categoryRef.measureLayout(
        scrollContentRef.current,
        (x, y) => {
          // Jump to the category with some offset for better visibility
          scrollViewRef.current?.scrollTo({
            y: Math.max(0, y - 20),
            animated: false,
          });

          // Highlight the category
          setHighlightedCategory(notificationType);

          // Mark as handled to prevent re-scrolling on subsequent layout changes
          hasScrolledToCategory.current = true;
        },
        () => {
          logger.warn('Failed to measure layout for category:', notificationType);
        },
      );
    }
  };

  // Reset scroll flag when notificationType changes
  useEffect(() => {
    hasScrolledToCategory.current = false;
  }, [notificationType]);

  return (
    <AppView>
      <ScrollingContentView isStack={true} ref={scrollViewRef} onLayout={handleContentLayout}>
        <ListSection>
          <ListSubheader>Permissions</ListSubheader>
          <PaddedContentView padTop={true}>
            <DataTable>
              {notificationPermissionStatus === RESULTS.BLOCKED && (
                <Text>
                  Notifications have been blocked by your device. You'll need to enable them for this app manually.
                </Text>
              )}
              {notificationPermissionStatus !== RESULTS.BLOCKED && (
                <PrimaryActionButton
                  testID={'pushAllowNotifications-button'}
                  buttonText={hasNotificationPermission ? 'Already Allowed' : 'Allow Push Notifications'}
                  onPress={handleEnable}
                  disabled={hasNotificationPermission}
                />
              )}
            </DataTable>
          </PaddedContentView>
        </ListSection>
        <ListSection>
          <ListSubheader>Categories</ListSubheader>
          <PaddedContentView padTop={true}>
            <Text variant={'bodyMedium'}>
              Pick the types of actions you want to receive as push notifications. This only controls what generates a
              notification on your device, not what to get notified for within Twitarr.
            </Text>
          </PaddedContentView>
          <PaddedContentView padTop={true}>
            <PrimaryActionButton
              testID={'enableAllCategories-button'}
              buttonColor={theme.colors.twitarrPositiveButton}
              buttonText={'Enable All Categories'}
              onPress={() => setAllValue(true)}
              disabled={!canEdit || notificationPermissionStatus !== RESULTS.GRANTED}
            />
          </PaddedContentView>
          <PaddedContentView>
            <PrimaryActionButton
              testID={'disableAllCategories-button'}
              buttonColor={theme.colors.twitarrNegativeButton}
              buttonText={'Disable All Categories'}
              onPress={() => setAllValue(false)}
              disabled={!canEdit || notificationPermissionStatus !== RESULTS.GRANTED}
            />
          </PaddedContentView>
          <View
            ref={ref => {
              scrollContentRef.current = ref;
            }}>
            {contentNotificationSections.map(group => {
              return (
                <FormSection key={group.title} title={group.title}>
                  {group.categories.map(category => {
                    const isHighlighted = highlightedCategory === category.configKey;
                    return (
                      <Animated.View
                        key={category.configKey}
                        ref={(ref: React.ComponentRef<typeof Animated.View> | null) => {
                          categoryRefs.current[category.configKey] = ref as ViewInstance | null;
                        }}
                        style={isHighlighted ? pulseAnimatedStyle : undefined}>
                        <SwitchRow
                          testID={`${category.configKey}-switch`}
                          label={category.title}
                          value={isPushEnabled(category.configKey)}
                          onValueChange={() => togglePush(category.configKey)}
                          disabled={!canEdit || !hasNotificationPermission || category.disabled}
                          helperText={category.description}
                        />
                      </Animated.View>
                    );
                  })}
                </FormSection>
              );
            })}
          </View>
        </ListSection>
        <ListSection>
          <ListSubheader>Temporary Mute</ListSubheader>
          <PaddedContentView padTop={true}>
            <Text variant={'bodyMedium'}>
              Temporarily mute push notifications from this app. This can be useful if there is a chat that is
              particularly distracting or you do not wish to be disturbed for a bit.
            </Text>
            {muteNotifications && (
              <PaddedContentView padTop={true}>
                <Text>
                  Resuming in <RelativeTimeTag date={muteNotifications} />
                </Text>
              </PaddedContentView>
            )}
          </PaddedContentView>
          <PaddedContentView>
            <AppSegmentedButtons
              buttons={muteButtons}
              value={muteDuration.toString()}
              onValueChange={toggleMuteDuration}
            />
          </PaddedContentView>
          <PaddedContentView>
            <PrimaryActionButton
              testID={'resume-button'}
              buttonText={'Resume'}
              onPress={resumeNotifications}
              disabled={!canEdit || !muteNotifications}
            />
          </PaddedContentView>
        </ListSection>
        <FormSection title={'Auto Cancel'}>
          <Text variant={'bodyMedium'}>
            Automatically dismiss push notifications for unread content when you have read the content. This can be
            useful if you tend to navigate to content (such as a Seamail conversation) without tapping on the
            notification and want the notification to go away.
          </Text>
          <SwitchRow
            testID={'markReadCancelPush-switch'}
            label={'Dismiss Notifications on Read'}
            value={markReadCancelPush}
            onValueChange={toggleMarkReadCancelPush}
            helperText={'Applies to Seamails, LFGs, and Private Events.'}
          />
        </FormSection>
      </ScrollingContentView>
    </AppView>
  );
};
