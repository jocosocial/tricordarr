import React, {memo, useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {AppChip} from '#src/Components/Chips/AppChip';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import {APIImage} from '#src/Components/Images/APIImage';
import {ListItem} from '#src/Components/Lists/ListItem';
import {QuartermasterListItemSwipeable} from '#src/Components/Swipeables/QuartermasterListItemSwipeable';
import {getUserBylineString} from '#src/Components/Text/Tags/UserBylineTag';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {QuartermasterCategory} from '#src/Enums/QuartermasterCategory';
import {ContentModerationStatusHelpers} from '#src/Helpers/Enums/ContentModerationStatusHelpers';
import {useQuartermasterViewer} from '#src/Hooks/Quartermaster/useQuartermasterViewer';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {
  canInteractWithQuartermasterItem,
  getQuartermasterItemTitle,
  getQuartermasterRowLines,
  isQuarantinedQuartermasterItem,
  isRestrictedQuartermasterItem,
} from '#src/Libraries/Quartermaster/QuartermasterAccess';
import {useIsOpenDetail} from '#src/Navigation/Split/useIsOpenDetail';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {QuartermasterData} from '#src/Structs/ControllerStructs';

interface QuartermasterListItemProps {
  item: QuartermasterData;
}

const THUMBNAIL_SIZE = 56;

/** The screen that highlights the row while it is open beside the list. Its Edit form opens on top and keeps it lit. */
const ITEM_SCREENS = [CommonStackComponents.quartermasterItemScreen];

/**
 * Compact row for a Quartermastarr item: photo (or a category icon), name, then the location and the owner (or
 * "Anonymous" when the owner's name is hidden) on lines of their own. Tapping opens the item, except for quarantined and
 * auto-quarantined items, which the viewer is not allowed to open, which render the server's masked text inert. The row
 * is highlighted while its item is open beside the list.
 */
const QuartermasterListItemInternal = ({item}: QuartermasterListItemProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const openPath = useOpenPath();
  const viewer = useQuartermasterViewer();
  const canOpen = canInteractWithQuartermasterItem(item, viewer);
  const restricted = isRestrictedQuartermasterItem(item);
  const quarantined = isQuarantinedQuartermasterItem(item);
  const isOpen = useIsOpenDetail(ITEM_SCREENS, 'itemID', item.itemID);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        item: {
          backgroundColor: isOpen ? theme.colors.secondaryContainer : theme.colors.background,
          ...commonStyles.paddingHorizontalSmall,
        },
        thumbnail: {
          width: THUMBNAIL_SIZE,
          height: THUMBNAIL_SIZE,
          ...commonStyles.roundedBorder,
          overflow: 'hidden',
          ...commonStyles.justifyCenter,
          ...commonStyles.alignItemsCenter,
          backgroundColor: theme.colors.surfaceVariant,
        },
        title: {
          ...commonStyles.bold,
          ...commonStyles.onBackground,
        },
        right: {
          ...commonStyles.justifyCenter,
        },
      }),
    [commonStyles, isOpen, theme.colors.background, theme.colors.secondaryContainer, theme.colors.surfaceVariant],
  );

  // A quarantined item's text is masked by the server, so the title is a plain notice and the row leaves out the masked
  // location.
  const title = getQuartermasterItemTitle(item);
  const lines = useMemo(() => getQuartermasterRowLines(item, owner => getUserBylineString(owner, false, true)), [item]);

  // Each line is cut on its own, so a long location never pushes the owner out of the row.
  const getDescription = useCallback(
    () => (
      <View>
        {lines.map(line => (
          <Text key={line} variant={'bodyMedium'} numberOfLines={1}>
            {line}
          </Text>
        ))}
      </View>
    ),
    [lines],
  );

  const onPress = useCallback(() => openPath(AppPaths.quartermasterItem(item.itemID)), [openPath, item.itemID]);

  const getLeft = useCallback(
    () => (
      <View style={styles.thumbnail}>
        {item.image ? (
          <APIImage
            path={item.image}
            mode={'cardcover'}
            staticSize={'thumb'}
            disableTouch={true}
            style={{height: THUMBNAIL_SIZE, width: THUMBNAIL_SIZE}}
          />
        ) : (
          <AppIcon
            icon={
              item.category === QuartermasterCategory.have ? AppIcons.quartermasterHave : AppIcons.quartermasterNeed
            }
          />
        )}
      </View>
    ),
    [item.image, item.category, styles.thumbnail],
  );

  const getRight = useCallback(
    () =>
      // Quarantined rows say so in their title; only the other restricted state (locked) needs a chip.
      restricted && !quarantined ? (
        <View style={styles.right}>
          <AppChip compact={true}>{ContentModerationStatusHelpers.getLabel(item.moderationStatus)}</AppChip>
        </View>
      ) : null,
    [restricted, quarantined, item.moderationStatus, styles.right],
  );

  return (
    <QuartermasterListItemSwipeable item={item} enabled={canOpen}>
      <ListItem
        testID={`quartermasterItem-${item.itemID}`}
        style={styles.item}
        title={title}
        titleStyle={styles.title}
        titleNumberOfLines={2}
        description={getDescription}
        left={getLeft}
        right={getRight}
        onPress={canOpen ? onPress : undefined}
      />
    </QuartermasterListItemSwipeable>
  );
};

/**
 * Memoized row for a Quartermastarr item, so list re-renders only touch rows that changed.
 */
export const QuartermasterListItem = memo(QuartermasterListItemInternal);
