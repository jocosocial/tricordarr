import React, {type ReactNode, useCallback, useMemo, useState} from 'react';
import {StyleSheet, type TextStyle, View, type ViewStyle} from 'react-native';
import {type List, Text} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {BaseListItem} from '#src/Components/Lists/BaseListItem';
import {useInsideRowGroup} from '#src/Context/Contexts/RowGroupContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useClipboard} from '#src/Hooks/UI/useClipboard';
import {toSecureString} from '#src/Libraries/StringUtils';

type ListItemDescription = React.ComponentProps<typeof List.Item>['description'];

interface DataFieldListItemProps {
  title?: string;
  description?: string | number | (() => ReactNode) | Element;
  onPress?: () => void;
  titleStyle?: TextStyle;
  descriptionStyle?: TextStyle;
  itemStyle?: ViewStyle;
  left?: () => ReactNode;
  icon?: string;
  onLongPress?: () => void;
  sensitive?: boolean;
  /**
   * Inside a `RowGroup`, put a short value on the right of its label on one line. At large text sizes it drops
   * below the label. Leave it off for long values such as IDs, URLs and tokens.
   */
  inline?: boolean;
  /** Show a chevron on the right to mark a row that opens a screen. */
  chevron?: boolean;
}

/** From this text scale up an inline value no longer fits beside its label, so it drops below. */
const INLINE_MAX_TEXT_SCALE = 1.3;

/**
 * List.Item wrapper for displaying information or data to the user in a consistent manner.
 * Unlike ListItem, this is intended to be a dumb "Text Title + Text Description" component.
 *
 * To build a fancy List.Item such as Forum Thread or Seamail Conversation use ListItem
 * as your base instead.
 */
export const DataFieldListItem = ({
  title,
  description,
  onPress,
  titleStyle,
  descriptionStyle,
  itemStyle,
  icon,
  left,
  onLongPress,
  sensitive = false,
  inline = false,
  chevron = false,
}: DataFieldListItemProps) => {
  const [showSensitive, setShowSensitive] = useState(false);
  const {commonStyles} = useStyles();
  const {setString} = useClipboard();
  const {theme} = useAppTheme();
  // The size text actually renders at: the chosen scale, or the device's at Default.
  const {scale: chosenScale, followsDevice, deviceScale} = useTextScale();
  const scale = followsDevice ? deviceScale : chosenScale;
  const inGroup = useInsideRowGroup();
  const styles = StyleSheet.create({
    title: {
      ...commonStyles.fontSizeLabel,
      ...titleStyle,
      ...commonStyles.onBackground,
    },
    description: {
      ...commonStyles.fontSizeDefault,
      ...descriptionStyle,
      ...commonStyles.onBackground,
    },
    item: {
      ...(icon ? commonStyles.paddingHorizontalSmall : undefined),
      ...itemStyle,
    },
    icon: {
      ...commonStyles.paddingTopSmall,
    },
    /**
     * Default paddingLeft was 16, rendered inconsistent when no icon was provided.
     * I like this better for all cases. Consistent padding on each side of an icon
     * and consistent with new smaller margins.
     */
    content: {
      ...commonStyles.paddingLeftSmall,
    },
    inlineTitle: {
      ...commonStyles.fontSizeDefault,
      ...titleStyle,
      ...commonStyles.onBackground,
    },
    inlineValue: {
      ...commonStyles.fontSizeDefault,
      ...commonStyles.flexShrink,
      color: theme.colors.onSurfaceVariant,
      textAlign: 'right',
    },
    right: {
      ...commonStyles.flexRow,
      ...commonStyles.alignItemsCenter,
      ...commonStyles.gapSmall,
      ...commonStyles.flexShrink,
      alignSelf: 'center',
    },
  });

  const getIcon = useCallback(
    () => (icon ? <AppIcon icon={icon} style={styles.icon} /> : undefined),
    [icon, styles.icon],
  );

  // Handle press: toggle sensitive visibility if sensitive is true, then call onPress if provided
  const handlePress = useCallback(() => {
    if (sensitive) {
      setShowSensitive(prev => !prev);
    }
    onPress?.();
  }, [sensitive, onPress]);

  // Mask sensitive string descriptions; wrap Element in callback for List.Item description type.
  // Paper's List.Item treats numeric 0 as falsy and hides the description, so stringify numbers.
  const displayDescription = useMemo((): ListItemDescription => {
    const resolvedDescription = typeof description === 'number' ? String(description) : description;
    if (sensitive && typeof resolvedDescription === 'string') {
      return showSensitive ? resolvedDescription : toSecureString(resolvedDescription);
    }
    if (React.isValidElement(resolvedDescription)) {
      return () => resolvedDescription;
    }
    return resolvedDescription as ListItemDescription;
  }, [description, sensitive, showSensitive]);

  // Only plain text gets the default copy. Any touch handler enables List.Item's touchable, which would then
  // take touches away from selectable or pressable content rendered by a description function or element.
  const copyDescription =
    typeof displayDescription === 'string' && displayDescription ? () => setString(displayDescription) : undefined;

  const isInline = inline && inGroup && scale < INLINE_MAX_TEXT_SCALE && typeof displayDescription === 'string';
  const showChevron = chevron && inGroup;

  const getRight = () => (
    <View style={styles.right}>
      {isInline ? (
        <Text style={styles.inlineValue} numberOfLines={1}>
          {displayDescription as string}
        </Text>
      ) : null}
      {showChevron ? <AppIcon icon={AppIcons.chevronRight} /> : null}
    </View>
  );

  return (
    <BaseListItem
      right={isInline || showChevron ? getRight : undefined}
      left={left || getIcon}
      style={styles.item}
      titleStyle={isInline ? styles.inlineTitle : styles.title}
      descriptionStyle={styles.description}
      description={isInline ? undefined : displayDescription}
      descriptionNumberOfLines={0}
      title={title}
      onPress={sensitive || onPress ? handlePress : undefined}
      onLongPress={onLongPress || copyDescription}
      contentStyle={styles.content}
    />
  );
};
