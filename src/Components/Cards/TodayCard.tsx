import React, {type ReactNode, useMemo} from 'react';
import {Pressable, StyleSheet, View, type ViewStyle} from 'react-native';
import {Card, IconButton, Text} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {AppConstants} from '#src/Libraries/AppConstants';

/** Margin around the dismiss button. It also supplies the title row's right inset. */
const DISMISS_MARGIN = 4;

/** Height of the dismiss button including its margin. The title row is never shorter, so every card's row matches. */
const TITLE_ROW_MIN_HEIGHT = AppConstants.minTouchTarget + 2 * DISMISS_MARGIN;

/** Side inset of the title row and content, matching Paper's own card padding so Today cards line up with the rest. */
const CARD_INSET = 16;

interface TodayCardProps {
  title: string;
  subtitle?: string;
  /** Icon shown just before the title. */
  icon?: string;
  /** Merged over the card's default style, e.g. `commonStyles.twitarrNeutral` for a colored background. */
  style?: ViewStyle;
  /**
   * Color of the title, subtitle, icon and dismiss button, for a background the default text color doesn't read on
   * (e.g. `commonStyles.onTwitarrButton.color`). Body text is the caller's and is styled by the caller.
   */
  color?: string;
  /** Makes the whole card pressable. Prefer `onHeaderPress` when the body has its own touch targets. */
  onPress?: () => void;
  /** Makes only the title row (not the dismiss button or the body) pressable, as a button, with no press highlight. */
  onHeaderPress?: () => void;
  /** Shows the dismiss X in the standard spot when provided. */
  onDismiss?: () => void;
  dismissTestID?: string;
  /** False removes the side padding around the children, for full-bleed content such as a timeline. */
  contentInset?: boolean;
  /** Rendered below the padded content, edge to edge (e.g. a card cover image). */
  footer?: ReactNode;
  children?: ReactNode;
}

/**
 * The shared frame for Today screen cards: a title row (optional icon, title, subtitle), the dismiss button in the same
 * place on every card, and consistent content padding. Build new Today cards on this instead of assembling a Paper
 * Card.Title and Card.Content, so the spacing and dismiss position cannot drift between cards.
 *
 * Only Paper's Card shell (surface, rounded corners, press handling) is used. The rows inside are plain Views with
 * explicit padding, so none of Paper's Card.Title sizing (fixed slot widths, minimum text heights, a vertically
 * centered right slot) applies. The dismiss button is anchored to the top of the row, so a taller row (a subtitle)
 * does not move it.
 */
export const TodayCard = ({
  title,
  subtitle,
  icon,
  style,
  color,
  onPress,
  onHeaderPress,
  onDismiss,
  dismissTestID,
  contentInset = true,
  footer,
  children,
}: TodayCardProps) => {
  const {theme} = useAppTheme();
  const {commonStyles, styleDefaults} = useStyles();

  const halfMargin = styleDefaults.marginSize / 2;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          backgroundColor: theme.colors.elevation.level1,
          overflow: 'hidden',
          ...style,
        },
        // The dismiss button's own margin supplies the right inset, so only the left is padded here.
        header: {
          flexDirection: 'row',
          alignItems: 'flex-start',
          paddingLeft: CARD_INSET,
        },
        // Centers a lone title in the minimum row height; a subtitle row is padded instead.
        titleBlock: {
          flex: 1,
          justifyContent: 'center',
          minHeight: TITLE_ROW_MIN_HEIGHT,
          paddingVertical: subtitle ? halfMargin : 0,
        },
        // Grown to the minimum touch target with the icon unchanged. The margin keeps the icon centered where Paper's
        // default 40dp button and 6dp margin put it (52dp footprint).
        dismissButton: {
          ...commonStyles.iconButtonMinTouchTarget,
          margin: DISMISS_MARGIN,
        },
        titleLine: {
          flexDirection: 'row',
          alignItems: 'center',
        },
        icon: {
          marginRight: halfMargin,
        },
        title: {
          flexShrink: 1,
          ...commonStyles.bold,
          ...(color ? {color} : {}),
        },
        subtitle: {
          ...(color ? {color} : {}),
        },
        content: {
          paddingHorizontal: contentInset ? CARD_INSET : 0,
          paddingBottom: halfMargin,
        },
      }),
    [style, color, theme, commonStyles, halfMargin, contentInset, subtitle],
  );

  // The title block's contents, wrapped in a button only when onHeaderPress is given.
  const titleContent = (
    <>
      <View style={styles.titleLine}>
        {icon && <AppIcon icon={icon} color={color} style={styles.icon} />}
        <Text variant={'titleMedium'} style={styles.title}>
          {title}
        </Text>
      </View>
      {subtitle && (
        <Text variant={'bodyLarge'} style={styles.subtitle}>
          {subtitle}
        </Text>
      )}
    </>
  );

  return (
    <Card style={styles.card} onPress={onPress}>
      <View style={styles.header}>
        {onHeaderPress ? (
          <Pressable style={styles.titleBlock} onPress={onHeaderPress} accessibilityRole={'button'}>
            {titleContent}
          </Pressable>
        ) : (
          <View style={styles.titleBlock}>{titleContent}</View>
        )}
        {onDismiss && (
          <IconButton
            icon={AppIcons.dismissCard}
            iconColor={color}
            onPress={onDismiss}
            style={styles.dismissButton}
            testID={dismissTestID}
          />
        )}
      </View>
      {children != null && <View style={styles.content}>{children}</View>}
      {footer}
    </Card>
  );
};
