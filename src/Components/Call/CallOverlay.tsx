import {useNavigation} from '@react-navigation/native';
import type {StackNavigationProp} from '@react-navigation/stack';
import React from 'react';
import {StyleSheet, TouchableOpacity, View} from 'react-native';
import ErrorBoundary from 'react-native-error-boundary';
import {IconButton, Text} from 'react-native-paper';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {AvatarImage} from '#src/Components/Images/AvatarImage';
import {CallState, useCall} from '#src/Context/Contexts/CallContext';
import {useLayout} from '#src/Context/Contexts/LayoutContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {createLogger} from '#src/Libraries/Logger';
import type {ChatStackParamList} from '#src/Navigation/Stacks/Chat/ChatStackComponents';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';

type NavigationProp = StackNavigationProp<ChatStackParamList>;

const logger = createLogger('CallOverlay.tsx');

const formatCallDuration = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
};

/**
 * Inner component that uses navigation hooks.
 * This will only render if navigation is available.
 * If navigation hooks throw errors (e.g., outside NavigationContainer),
 * the ErrorBoundary will catch them and render the fallback.
 */
const CallOverlayInner = () => {
  const {currentCall, callState, callDuration, endCall} = useCall();
  const {theme} = useAppTheme();
  const {headerHeightValue} = useLayout();
  const insets = useSafeAreaInsets();

  // useNavigation will throw if not inside NavigationContainer - ErrorBoundary will catch it
  const navigation = useNavigation<NavigationProp>();
  const openPath = useOpenPath();

  // Place overlay below stack header when present, otherwise below status/safe area
  const topOffset = headerHeightValue > 0 ? headerHeightValue : insets.top;

  // Track if we're on the ActiveCallScreen using navigation state listener
  // This avoids using useNavigationState which throws outside a navigator
  const [isOnActiveCallScreen, setIsOnActiveCallScreen] = React.useState(false);

  React.useEffect(() => {
    // Try to get current route name from navigation state
    const updateRoute = () => {
      try {
        const state = navigation.getState();
        if (state) {
          const findActiveRoute = (navState: any): any => {
            if (!navState) return null;
            if (navState.index !== undefined && navState.routes) {
              const route = navState.routes[navState.index];
              if (route.state) {
                return findActiveRoute(route.state);
              }
              return route;
            }
            return navState;
          };
          const activeRoute = findActiveRoute(state);
          setIsOnActiveCallScreen(activeRoute?.name === CommonStackComponents.krakenTalkActiveCallScreen);
        }
      } catch {
        // Navigation state not available - assume we're not on ActiveCallScreen
        setIsOnActiveCallScreen(false);
      }
    };

    // Update on mount
    updateRoute();

    // Listen for navigation state changes
    const unsubscribe = navigation.addListener('state', updateRoute);

    return unsubscribe;
  }, [navigation]);

  // Only show overlay when call is active and not on ActiveCallScreen
  if (callState !== CallState.ACTIVE || !currentCall || isOnActiveCallScreen) {
    return null;
  }

  const handlePress = () => {
    // Navigate to ActiveCallScreen
    openPath(AppPaths.krakenTalkActiveCall({callID: currentCall.callID}), {mode: 'popToOrPush'});
  };

  const handleEndCall = async () => {
    await endCall();
  };

  return (
    <TouchableOpacity
      style={[styles.container, {top: topOffset}]}
      onPress={handlePress}
      activeOpacity={0.8}
      testID={'callOverlay-button'}>
      <View style={[styles.content, {backgroundColor: theme.colors.surface}]}>
        <View style={styles.avatarContainer}>
          <AvatarImage userHeader={currentCall.remoteUser} small={true} />
        </View>

        <View style={styles.infoContainer}>
          <Text variant={'bodyMedium'} style={styles.username} numberOfLines={1}>
            {currentCall.remoteUser.username}
          </Text>
          <Text
            variant={'bodySmall'}
            style={[styles.duration, {color: theme.colors.onSurfaceVariant}]}
            testID={'callOverlayStatus-text'}>
            {formatCallDuration(callDuration)}
          </Text>
        </View>

        <IconButton
          icon={'phone-hangup'}
          size={24}
          iconColor={theme.colors.onError}
          containerColor={theme.colors.error}
          onPress={handleEndCall}
          testID={'callOverlayHangUp-button'}
          style={styles.endButton}
        />
      </View>
    </TouchableOpacity>
  );
};

/**
 * Fallback component when navigation is not available
 */
const CallOverlayFallback = () => {
  // Just return null - overlay won't show if navigation isn't available
  return null;
};

/**
 * Floating overlay component that appears when user navigates away from ActiveCallScreen
 * during an active call. Allows user to quickly return to the call screen.
 *
 * Wrapped in error boundary to handle cases where navigation context is not available.
 */
export const CallOverlay = () => {
  const {currentCall, callState} = useCall();

  // Only try to render if there's an active call
  if (callState !== CallState.ACTIVE || !currentCall) {
    return null;
  }

  // Wrap in ErrorBoundary to catch navigation context errors
  // If navigation hooks fail (outside navigation context or not in a navigator), fallback renders nothing
  return (
    <ErrorBoundary
      FallbackComponent={CallOverlayFallback}
      onError={(error, _errorInfo) => {
        // Log the error for debugging, but don't crash the app
        logger.warn('Navigation context error (this is expected if rendered outside a navigator):', error.message);
      }}>
      <CallOverlayInner />
    </ErrorBoundary>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    paddingHorizontal: 10,
    paddingTop: 10,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  avatarContainer: {
    marginRight: 12,
  },
  infoContainer: {
    flex: 1,
  },
  username: {
    fontWeight: '500',
  },
  duration: {
    marginTop: 2,
  },
  endButton: {
    margin: 0,
  },
});
