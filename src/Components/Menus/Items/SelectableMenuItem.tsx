import React, {useEffect, useId, useRef} from 'react';
import {type LayoutChangeEvent, StyleSheet} from 'react-native';
import {Menu} from 'react-native-paper';
import type {IconSource} from 'react-native-paper/src/components/Icon';

import {AppBadge} from '#src/Components/Badges/AppBadge';
import {useAppMenuScroll} from '#src/Components/Menus/AppMenu';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';

// Static: doesn't depend on commonStyles, theme, or props. The title grows to fill the row so the
// check stays at the right edge. Using `space-between` on the row instead strands the title at the
// far right when an item has a leading icon but no check (unselected).
const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
  },
});

interface SelectableMenuItemProps {
  selected?: boolean;
  title: string;
  onPress: () => void;
  leadingIcon?: IconSource;
  disabled?: boolean;
  /** Unread items behind this choice, shown where the check goes until it is selected. */
  unreadCount?: number;
  testID?: string;
}

/**
 * Generic Menu item for selectable filters and such.
 */
export const SelectableMenuItem = (props: SelectableMenuItemProps) => {
  const {commonStyles} = useStyles();
  const id = useId();
  const {registerItem, unregisterItem} = useAppMenuScroll();
  const layoutRef = useRef({y: 0, height: 0});

  const handleLayout = (event: LayoutChangeEvent) => {
    const {y, height} = event.nativeEvent.layout;
    layoutRef.current = {y, height};
    registerItem(id, {y, height, selected: !!props.selected});
  };

  // Re-report on selection change without a new layout pass (e.g. selection toggled elsewhere).
  useEffect(() => {
    registerItem(id, {...layoutRef.current, selected: !!props.selected});
  }, [id, props.selected, registerItem]);

  useEffect(() => {
    return () => unregisterItem(id);
  }, [id, unregisterItem]);

  const showUnread = !props.selected && !!props.unreadCount;
  const renderUnread = () => <AppBadge>{props.unreadCount}</AppBadge>;

  return (
    <Menu.Item
      testID={props.testID}
      accessibilityLabel={showUnread ? `${props.title}, ${props.unreadCount} unread` : undefined}
      title={props.title}
      style={props.selected ? commonStyles.surfaceVariant : undefined}
      contentStyle={styles.content}
      trailingIcon={props.selected ? AppIcons.check : showUnread ? renderUnread : undefined}
      onPress={props.onPress}
      leadingIcon={props.leadingIcon}
      disabled={props.disabled}
      onLayout={handleLayout}
    />
  );
};
