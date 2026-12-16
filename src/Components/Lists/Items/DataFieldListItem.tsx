import React, {type ReactNode, useCallback, useMemo, useState} from 'react';
import {StyleSheet, type TextStyle, type ViewStyle} from 'react-native';
import type {List} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {BaseListItem} from '#src/Components/Lists/BaseListItem';
import {useStyles} from '#src/Context/Contexts/StyleContext';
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
}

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
}: DataFieldListItemProps) => {
  const [showSensitive, setShowSensitive] = useState(false);
  const {commonStyles} = useStyles();
  const {setString} = useClipboard();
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

  return (
    <BaseListItem
      left={left || getIcon}
      style={styles.item}
      titleStyle={styles.title}
      descriptionStyle={styles.description}
      description={displayDescription}
      descriptionNumberOfLines={0}
      title={title}
      onPress={sensitive || onPress ? handlePress : undefined}
      onLongPress={onLongPress || copyDescription}
      contentStyle={styles.content}
    />
  );
};
