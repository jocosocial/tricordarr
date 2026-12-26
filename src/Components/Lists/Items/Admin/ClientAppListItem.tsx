import React, {memo, useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {APIImage} from '#src/Components/Images/APIImage';
import {ListItem} from '#src/Components/Lists/ListItem';
import {useInsideRowGroup} from '#src/Context/Contexts/RowGroupContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {ClientAppPlatformHelpers} from '#src/Helpers/Enums/ClientAppPlatformHelpers';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {ClientAppData} from '#src/Structs/AdminControllerStructs';

interface ClientAppListItemProps {
  app: ClientAppData;
}

const THUMBNAIL_SIZE = 56;

/**
 * Compact row for a client app, laid out like a Quartermastarr item: the app's icon (or a placeholder), its name, and
 * "developer · platforms". Tapping opens the app for editing.
 */
const ClientAppListItemInternal = ({app}: ClientAppListItemProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const openPath = useOpenPath();
  const inGroup = useInsideRowGroup();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        item: {
          backgroundColor: theme.colors.background,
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
        // The card cover rounds itself by three times the theme radius, which leaves grey wedges inside the thumbnail's
        // smaller radius. The thumbnail clips the image, so the image itself stays square.
        image: {
          height: THUMBNAIL_SIZE,
          width: THUMBNAIL_SIZE,
          borderRadius: 0,
        },
        title: {
          ...commonStyles.bold,
          ...commonStyles.onBackground,
        },
        chevron: {alignSelf: 'center'},
      }),
    [commonStyles, theme.colors.background, theme.colors.surfaceVariant],
  );

  const description = `${app.developer} · ${app.platforms.map(ClientAppPlatformHelpers.getLabel).join(', ')}`;

  const onPress = useCallback(
    () => openPath(AppPaths.adminClientAppEdit(app.clientAppID)),
    [openPath, app.clientAppID],
  );

  const getLeft = useCallback(
    () => (
      <View style={styles.thumbnail}>
        {app.image ? (
          <APIImage path={app.image} mode={'cardcover'} staticSize={'thumb'} disableTouch={true} style={styles.image} />
        ) : (
          <AppIcon icon={AppIcons.webview} />
        )}
      </View>
    ),
    [app.image, styles.thumbnail, styles.image],
  );

  // The row opens the edit screen, so in a group it ends in a chevron like the other rows there.
  const getRight = useCallback(() => <AppIcon icon={AppIcons.chevronRight} style={styles.chevron} />, [styles.chevron]);

  return (
    <ListItem
      testID={`clientApp-${app.clientAppID}`}
      style={styles.item}
      title={app.name}
      titleStyle={styles.title}
      titleNumberOfLines={2}
      description={description}
      descriptionNumberOfLines={2}
      left={getLeft}
      right={inGroup ? getRight : undefined}
      onPress={onPress}
    />
  );
};

/**
 * Memoized row for a client app, so list re-renders only touch rows that changed.
 */
export const ClientAppListItem = memo(ClientAppListItemInternal);
