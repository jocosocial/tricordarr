import React, {memo, useCallback, useMemo} from 'react';
import {StyleSheet} from 'react-native';
import {Text} from 'react-native-paper';

import {ListItem} from '#src/Components/Lists/ListItem';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {LocationData} from '#src/Structs/ControllerStructs';

interface LocationListItemProps {
  location: LocationData;
}

/**
 * Row for a location: its name in bold, its address (and "Hidden" when it is) beneath, and where it came from
 * (Sched or Custom) on the right. Tapping opens it for editing.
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
        // ListItem pads its content on the left for a leading icon, which this row doesn't have.
        content: {
          paddingLeft: 0,
        },
        title: {
          ...commonStyles.bold,
          ...commonStyles.onBackground,
        },
        source: {
          ...commonStyles.onSurfaceVariant,
        },
      }),
    [commonStyles, theme.colors.background],
  );

  const onPress = useCallback(() => openPath(AppPaths.adminLocationEdit(location.locationID)), [openPath, location]);
  // A row with nothing to show still renders this line, as a non-breaking space, so every row is the same height at
  // any text size.
  const description =
    [location.address, location.isHidden ? 'Hidden' : undefined].filter(Boolean).join(' · ') || '\u00A0';
  const getRight = useCallback(
    () => <Text style={styles.source}>{location.schedID ? 'Sched' : 'Custom'}</Text>,
    [location.schedID, styles.source],
  );

  return (
    <ListItem
      testID={`location-${location.locationID}`}
      style={styles.item}
      contentStyle={styles.content}
      title={location.name}
      titleStyle={styles.title}
      titleNumberOfLines={2}
      description={description}
      descriptionNumberOfLines={2}
      right={getRight}
      onPress={onPress}
    />
  );
};

/**
 * Memoized row for a location, so list re-renders only touch rows that changed.
 */
export const LocationListItem = memo(LocationListItemInternal);
