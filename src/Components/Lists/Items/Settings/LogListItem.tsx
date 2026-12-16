import React, {useMemo} from 'react';
import {StyleSheet} from 'react-native';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {BaseListItem} from '#src/Components/Lists/BaseListItem';
import {useStyles} from '#src/Context/Contexts/StyleContext';

interface LogListItemProps {
  /** First line, usually a timestamp and a short classification. Never truncated. */
  title: string;
  /** Second line: the logged message. Never truncated. */
  description: string;
  /** Overrides the title color, e.g. to tint by severity. */
  titleColor?: string;
  /** Draws an icon before the text. Rows without one sit flush left. */
  leftIcon?: string;
  leftIconColor?: string;
  onPress?: () => void;
  onLongPress?: () => void;
}

/**
 * The shared row for the app's log screens (the app log and the notification log): a compact, full-text
 * title and description with an optional leading icon. It is presentational only; each screen's wrapper
 * supplies the text and decides what a press or long press does.
 */
export const LogListItem = ({
  title,
  description,
  titleColor,
  leftIcon,
  leftIconColor,
  onPress,
  onLongPress,
}: LogListItemProps) => {
  const {commonStyles} = useStyles();
  const hasLeftIcon = leftIcon !== undefined;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        title: {
          ...commonStyles.fontSizeLabel,
          ...commonStyles.onBackground,
          ...(titleColor ? {color: titleColor} : undefined),
        },
        description: {
          ...commonStyles.fontSizeDefault,
          ...commonStyles.onBackground,
        },
        item: {
          ...commonStyles.paddingHorizontalSmall,
          ...commonStyles.paddingVerticalZero,
        },
        // A leading icon needs a gap before the text; rows without one sit flush left.
        content: {
          ...(hasLeftIcon ? commonStyles.paddingLeftSmall : commonStyles.paddingLeftZero),
          ...commonStyles.paddingRightZero,
        },
        icon: {
          ...commonStyles.paddingTopSmall,
        },
      }),
    [commonStyles, titleColor, hasLeftIcon],
  );

  const left = useMemo(
    () =>
      leftIcon !== undefined ? () => <AppIcon icon={leftIcon} color={leftIconColor} style={styles.icon} /> : undefined,
    [leftIcon, leftIconColor, styles.icon],
  );

  return (
    <BaseListItem
      title={title}
      titleNumberOfLines={0}
      description={description}
      descriptionNumberOfLines={0}
      left={left}
      titleStyle={styles.title}
      descriptionStyle={styles.description}
      style={styles.item}
      contentStyle={styles.content}
      onPress={onPress}
      onLongPress={onLongPress}
    />
  );
};
