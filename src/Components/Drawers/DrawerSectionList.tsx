import * as React from 'react';
import {useMemo} from 'react';
import {ScrollView, StyleSheet, type TextStyle} from 'react-native';
import DeviceInfo from 'react-native-device-info';
import {Drawer as PaperDrawer} from 'react-native-paper';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {AppBadge} from '#src/Components/Badges/AppBadge';
import {useDrawerItemPress} from '#src/Hooks/UI/useDrawerItemPress';
import {useDrawerSections} from '#src/Hooks/UI/useDrawerSections';
import type {DrawerItem} from '#src/Libraries/Drawer/DrawerSections';

interface DrawerSectionListProps {
  /**
   * Pad the top of the content by the top safe-area inset. The modal drawer fills the screen height and sets it; the
   * rail overlay sits under its own pinned header and does not.
   */
  padTop?: boolean;
}

interface DrawerRowBadgeProps {
  itemKey: string;
  count: number;
  badgeStyle?: TextStyle;
}

/**
 * The count at the end of a drawer row, in the item's own badge style when it has one. Paper's Badge is
 * `alignSelf: 'flex-end'`, which sits it low beside the row label, so this centers it.
 */
const DrawerRowBadge = ({itemKey, count, badgeStyle}: DrawerRowBadgeProps) => {
  const styles = useMemo(() => StyleSheet.create({badge: {alignSelf: 'center', ...badgeStyle}}), [badgeStyle]);
  return (
    <AppBadge style={styles.badge} testID={`drawer-${itemKey}-badge`}>
      {count}
    </AppBadge>
  );
};

/**
 * The drawer contents as one scrolling list: every section and row the user's roles allow (Main with the five tabs
 * first, where no bottom bar shows them), then the version footer. Rendered by the modal drawer and by the overlay
 * rail, so both show the same rows. It is a single ScrollView with nothing pinned beside it, so the whole drawer
 * scrolls vertically and a horizontal drag anywhere on it reaches the drawer's own swipe-to-close pan (which fails
 * on vertical movement, so the two do not fight). The content pads the bottom safe-area inset and scrolls under it.
 */
export const DrawerSectionList = ({padTop = false}: DrawerSectionListProps) => {
  const sections = useDrawerSections();
  const onItemPress = useDrawerItemPress();
  const insets = useSafeAreaInsets();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        content: {
          paddingTop: padTop ? insets.top : 0,
          paddingBottom: insets.bottom,
        },
      }),
    [insets.bottom, insets.top, padTop],
  );

  const getBadge = React.useCallback((item: DrawerItem) => {
    const count = item.badge;
    return count ? <DrawerRowBadge itemKey={item.key} count={count} badgeStyle={item.badgeStyle} /> : undefined;
  }, []);

  return (
    <ScrollView scrollsToTop={false} contentContainerStyle={styles.content}>
      {sections.map(section => (
        <PaperDrawer.Section key={section.title} title={section.title} showDivider={false}>
          {section.items.map(item => (
            <PaperDrawer.Item
              key={item.key}
              label={item.label}
              icon={item.icon}
              active={item.active}
              onPress={() => onItemPress(item)}
              right={item.badge ? () => getBadge(item) : undefined}
            />
          ))}
        </PaperDrawer.Section>
      ))}
      <PaperDrawer.Section title={`Version ${DeviceInfo.getVersion()}`} showDivider={false}>
        <></>
      </PaperDrawer.Section>
    </ScrollView>
  );
};
