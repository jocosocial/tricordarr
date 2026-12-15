import React, {memo, useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {APIImage} from '#src/Components/Images/APIImage';
import {ListItem} from '#src/Components/Lists/ListItem';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {ClientAppPlatformHelpers} from '#src/Helpers/Enums/ClientAppPlatformHelpers';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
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
  const navigation = useCommonStack();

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
      }),
    [commonStyles, theme.colors.background, theme.colors.surfaceVariant],
  );

  const description = `${app.developer} · ${app.platforms.map(ClientAppPlatformHelpers.getLabel).join(', ')}`;

  const onPress = useCallback(
    () => navigation.push(CommonStackComponents.adminClientAppEditScreen, {clientAppID: app.clientAppID}),
    [navigation, app.clientAppID],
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
      onPress={onPress}
    />
  );
};

/**
 * Memoized row for a client app, so list re-renders only touch rows that changed.
 */
export const ClientAppListItem = memo(ClientAppListItemInternal);
