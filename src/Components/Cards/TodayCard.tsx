import React, {type ReactNode, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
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

export type TodayCardTone = 'surface' | 'positive' | 'neutral' | 'negative';

interface TodayCardProps {
  title: string;
  subtitle?: string;
  /** Icon shown just before the title. */
  icon?: string;
  /** Background color family. Colored tones need their text to use `commonStyles.onTwitarrButton`. */
  tone?: TodayCardTone;
  onPress?: () => void;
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
  tone = 'surface',
  onPress,
  onDismiss,
  dismissTestID,
  contentInset = true,
  footer,
  children,
}: TodayCardProps) => {
  const {theme} = useAppTheme();
  const {commonStyles, styleDefaults} = useStyles();

  const isColored = tone !== 'surface';
  const toneCardStyle = {
    surface: undefined,
    positive: commonStyles.twitarrPositive,
    neutral: commonStyles.twitarrNeutral,
    negative: commonStyles.twitarrNegative,
  }[tone];
  const onToneColor = isColored ? commonStyles.onTwitarrButton.color : undefined;
  const halfMargin = styleDefaults.marginSize / 2;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          ...toneCardStyle,
          ...(isColored ? {} : {backgroundColor: theme.colors.elevation.level1}),
          overflow: 'hidden',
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
          ...(isColored ? commonStyles.onTwitarrButton : {}),
        },
        subtitle: {
          ...(isColored ? commonStyles.onTwitarrButton : {}),
        },
        content: {
          paddingHorizontal: contentInset ? CARD_INSET : 0,
          paddingBottom: halfMargin,
        },
      }),
    [toneCardStyle, isColored, theme, commonStyles, halfMargin, contentInset, subtitle],
  );

  return (
    <Card style={styles.card} onPress={onPress}>
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <View style={styles.titleLine}>
            {icon && <AppIcon icon={icon} color={onToneColor} style={styles.icon} />}
            <Text variant={'titleMedium'} style={styles.title}>
              {title}
            </Text>
          </View>
          {subtitle && (
            <Text variant={'bodyLarge'} style={styles.subtitle}>
              {subtitle}
            </Text>
          )}
        </View>
        {onDismiss && (
          <IconButton
            icon={AppIcons.dismissCard}
            iconColor={onToneColor}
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
