import React from 'react';
import {StyleSheet, TouchableOpacity, View} from 'react-native';
import {IconButton, Text} from 'react-native-paper';

import {AvatarImage} from '#src/Components/Images/AvatarImage';
import {PhotostreamImageActionsMenu} from '#src/Components/Menus/Photostream/PhotostreamImageActionsMenu';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {UserBylineTag} from '#src/Components/Text/Tags/UserBylineTag';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {PhotostreamImageData} from '#src/Structs/ControllerStructs';

interface PhotostreamAuthorViewProps {
  image: PhotostreamImageData;
  hideMenuButton?: boolean;
}

/**
 * Author row of a photo: avatar, name, the time and where it was taken (tapping the place opens the map), and the
 * actions menu.
 */
export const PhotostreamImageHeaderView = ({image, hideMenuButton}: PhotostreamAuthorViewProps) => {
  const {commonStyles} = useStyles();
  const [menuVisible, setMenuVisible] = React.useState(false);
  const openMenu = () => setMenuVisible(true);
  const closeMenu = () => setMenuVisible(false);
  const openPath = useOpenPath();

  const styles = StyleSheet.create({
    viewContainer: {
      ...commonStyles.flexRow,
      ...commonStyles.paddingVerticalSmall,
      ...commonStyles.paddingHorizontalSmall,
      ...commonStyles.alignItemsCenter,
    },
    avatarContainer: {
      ...commonStyles.marginRightSmall,
    },
    rowContainer: {
      ...commonStyles.flex,
    },
    menuIconButton: {
      ...commonStyles.marginZero,
    },
    detailRow: {
      ...commonStyles.flexRow,
      ...commonStyles.alignItemsCenter,
    },
    location: {
      ...commonStyles.flexShrink,
      minWidth: 0,
    },
  });

  const onHeaderPress = () => openPath(AppPaths.userProfile(image.author.userID));
  const onLocationPress = () => openPath(AppPaths.map({location: image.location}));

  return (
    <View style={styles.viewContainer}>
      <TouchableOpacity style={styles.avatarContainer} onPress={onHeaderPress}>
        <AvatarImage userHeader={image.author} />
      </TouchableOpacity>
      <View style={styles.rowContainer}>
        <TouchableOpacity onPress={onHeaderPress}>
          <UserBylineTag user={image.author} style={commonStyles.bold} />
        </TouchableOpacity>
        <View style={styles.detailRow}>
          <RelativeTimeTag date={new Date(image.createdAt)} variant={'labelMedium'} />
          {!!image.location && (
            <>
              <Text variant={'labelMedium'}>{' · '}</Text>
              <Text variant={'labelMedium'} style={styles.location} numberOfLines={1} onPress={onLocationPress}>
                {image.location}
              </Text>
            </>
          )}
        </View>
      </View>
      {!hideMenuButton && (
        <View>
          <PhotostreamImageActionsMenu
            anchor={<IconButton icon={AppIcons.menu} style={styles.menuIconButton} onPress={openMenu} />}
            image={image}
            closeMenu={closeMenu}
            visible={menuVisible}
          />
        </View>
      )}
    </View>
  );
};
