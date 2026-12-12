import * as React from 'react';
import {ScrollView} from 'react-native';
import DeviceInfo from 'react-native-device-info';
import {Badge, Drawer as PaperDrawer} from 'react-native-paper';

import {useDrawerItemPress} from '#src/Hooks/UI/useDrawerItemPress';
import {useDrawerSections} from '#src/Hooks/UI/useDrawerSections';
import type {DrawerItem} from '#src/Libraries/Drawer/DrawerSections';

interface DrawerSectionListProps {
  /** The `key` of the row to show as active. Only the expanded rail has one; the modal drawer passes none. */
  activeKey?: string;
}

/**
 * The scrolling drawer contents: every section and row the user's roles allow, then the version footer. Rendered by
 * the modal drawer on compact and by the overlay rail below its pinned tabs, so both show the same rows.
 */
export const DrawerSectionList = ({activeKey}: DrawerSectionListProps) => {
  const sections = useDrawerSections();
  const onItemPress = useDrawerItemPress();

  const getBadge = React.useCallback((item: DrawerItem) => {
    const count = item.badge;
    return count ? <Badge>{count}</Badge> : undefined;
  }, []);

  return (
    <ScrollView scrollsToTop={false}>
      {sections.map(section => (
        <PaperDrawer.Section key={section.title} title={section.title} showDivider={false}>
          {section.items.map(item => (
            <PaperDrawer.Item
              key={item.key}
              label={item.label}
              icon={item.icon}
              active={item.key === activeKey}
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
