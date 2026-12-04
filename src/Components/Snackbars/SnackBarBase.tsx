import React from 'react';
import {type Animated, type StyleProp, StyleSheet, type ViewStyle} from 'react-native';
import {Snackbar, Text} from 'react-native-paper';

import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import type {StringOrError} from '#src/Types';

export interface SnackBarBaseProps {
  message: StringOrError;
  setMessage: (e: StringOrError) => void;
  actionLabel?: string;
  duration?: number;
  messagePrefix?: string;
  style?: StyleProp<ViewStyle>;
  wrapperStyle?: StyleProp<ViewStyle>;
  elevation?: 0 | 1 | 2 | 3 | 4 | 5 | Animated.Value;
}

export const SnackBarBase = ({
  setMessage,
  style,
  wrapperStyle,
  message = '',
  actionLabel = 'Close',
  duration = 5000,
  messagePrefix = '',
  elevation,
}: SnackBarBaseProps) => {
  const {theme} = useAppTheme();

  // Snackbar uses .onSurface color, so we need to invert
  // any custom text.
  // https://callstack.github.io/react-native-paper/docs/components/Snackbar/
  const styles = StyleSheet.create({
    text: {
      color: theme.colors.surface,
    },
  });

  return (
    <Snackbar
      style={style}
      wrapperStyle={wrapperStyle}
      duration={duration}
      visible={!!message}
      action={{label: actionLabel}}
      elevation={elevation}
      onDismiss={() => setMessage(undefined)}>
      <Text style={styles.text}>
        {typeof message === 'string' ? messagePrefix : '🚨 '}
        {typeof message === 'string' ? message : message?.message || 'An error occurred'}
      </Text>
    </Snackbar>
  );
};
