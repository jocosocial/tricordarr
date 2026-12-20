import React, {memo, useCallback, useMemo} from 'react';
import {StyleSheet} from 'react-native';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {ListItem} from '#src/Components/Lists/ListItem';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {LocationData} from '#src/Structs/ControllerStructs';

interface LocationListItemProps {
  location: LocationData;
}

/**
 * Row for a location: its name in bold, then its address with "Hidden" and "Sched" or "Custom" markers beneath.
 * Tapping opens it for editing.
 */
const LocationListItemInternal = ({location}: LocationListItemProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const openPath = useOpenPath();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        item: {
          backgroundColor: theme.colors.background,
          ...commonStyles.paddingHorizontalSmall,
        },
        title: {
          ...commonStyles.bold,
          ...commonStyles.onBackground,
        },
      }),
    [commonStyles, theme.colors.background],
  );

  const onPress = useCallback(() => openPath(AppPaths.adminLocationEdit(location.locationID)), [openPath, location]);
  const description = [
    location.address,
    location.isHidden ? 'Hidden' : undefined,
    location.schedID ? 'Sched' : 'Custom',
  ]
    .filter(Boolean)
    .join(' · ');
  const getLeft = useCallback(
    () => <AppIcon icon={location.isHidden ? AppIcons.hide : AppIcons.map} />,
    [location.isHidden],
  );

  return (
    <ListItem
      testID={`location-${location.locationID}`}
      style={styles.item}
      title={location.name}
      titleStyle={styles.title}
      titleNumberOfLines={2}
      description={description}
      descriptionNumberOfLines={2}
      left={getLeft}
      onPress={onPress}
    />
  );
};

/**
 * Memoized row for a location, so list re-renders only touch rows that changed.
 */
export const LocationListItem = memo(LocationListItemInternal);
