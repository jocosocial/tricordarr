import React, {useMemo} from 'react';
import {StyleSheet, type TextStyle, TouchableOpacity, View, type ViewStyle} from 'react-native';
import {IconButton, Text} from 'react-native-paper';
import type {MD3TypescaleKey} from 'react-native-paper/src/types';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {AppConstants} from '#src/Libraries/AppConstants';

export type WarningViewVariant = 'error' | 'negative' | 'neutral';

interface BaseWarningViewProps {
  variant?: WarningViewVariant;
  title?: string;
  message: string;
  messageVariant?: keyof typeof MD3TypescaleKey;
  visible?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  containerStyle?: ViewStyle;
  titleStyle?: TextStyle;
  messageStyle?: TextStyle;
  /** When provided, renders a dismiss ("X") button in the top-right corner that calls this on press. */
  onDismiss?: () => void;
  /** Color of the dismiss icon. Defaults to the resolved title/message text color. */
  dismissIconColor?: string;
}

/**
 * Shared colored-bar warning used for status notices. Renders a pressable container when
 * `onPress` or `onLongPress` is provided; otherwise a plain View.
 */
export const BaseWarningView = ({
  variant = 'error',
  title,
  message,
  messageVariant,
  visible = true,
  onPress,
  onLongPress,
  disabled,
  containerStyle,
  titleStyle,
  messageStyle,
  onDismiss,
  dismissIconColor,
}: BaseWarningViewProps) => {
  const {commonStyles} = useStyles();
  const hasDismiss = !!onDismiss;

  const styles = useMemo(() => {
    const backgroundStyle =
      variant === 'negative'
        ? commonStyles.twitarrNegative
        : variant === 'neutral'
          ? commonStyles.twitarrNeutral
          : commonStyles.errorContainer;
    const textStyle = variant === 'error' ? commonStyles.errorContainer : commonStyles.onTwitarrButton;

    return StyleSheet.create({
      container: {
        ...backgroundStyle,
        ...commonStyles.alignItemsCenter,
        ...commonStyles.paddingVerticalSmall,
        ...(hasDismiss ? {minHeight: AppConstants.minTouchTarget, justifyContent: 'center' as const} : {}),
        ...containerStyle,
        position: 'relative',
      },
      title: {
        ...textStyle,
        ...commonStyles.bold,
        ...commonStyles.textCenter,
        ...commonStyles.fullWidth,
        ...titleStyle,
      },
      message: {
        ...textStyle,
        ...commonStyles.textCenter,
        ...commonStyles.fullWidth,
        ...messageStyle,
      },
      // The banner is short, so the 18dp icon stays small and only its touchable square grows to the minimum touch
      // target. The banner keeps at least that height so the square never hangs outside it, where touches are lost.
      dismissButton: {
        position: 'absolute',
        top: 0,
        right: 0,
        margin: 0,
        width: AppConstants.minTouchTarget,
        height: AppConstants.minTouchTarget,
        borderRadius: AppConstants.minTouchTarget / 2,
      },
    });
  }, [commonStyles, containerStyle, hasDismiss, messageStyle, titleStyle, variant]);

  const resolvedMessageVariant = messageVariant ?? (title ? 'labelMedium' : undefined);
  const isPressable = !!(onPress || onLongPress);

  if (!visible) {
    return null;
  }

  const content = (
    <>
      {title ? <Text style={styles.title}>{title}</Text> : null}
      <Text variant={resolvedMessageVariant} style={styles.message}>
        {message}
      </Text>
      {onDismiss ? (
        <IconButton
          icon={AppIcons.dismissCard}
          size={18}
          style={styles.dismissButton}
          iconColor={dismissIconColor ?? (styles.message.color as string | undefined)}
          onPress={onDismiss}
        />
      ) : null}
    </>
  );

  // Only wrap in TouchableOpacity when there's an actual onPress/onLongPress to serve.
  // Doing this unconditionally would give purely informational banners (e.g. ones that
  // only set onDismiss) a misleading press-opacity animation, expose them to screen
  // readers as tappable when they aren't, and add a second, functionless touch target
  // competing with the nested dismiss IconButton.
  if (isPressable) {
    return (
      <TouchableOpacity disabled={disabled} style={styles.container} onPress={onPress} onLongPress={onLongPress}>
        {content}
      </TouchableOpacity>
    );
  }

  return <View style={styles.container}>{content}</View>;
};
