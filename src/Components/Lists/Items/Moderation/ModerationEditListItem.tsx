import React, {useMemo} from 'react';
import {StyleSheet, TouchableOpacity, View} from 'react-native';
import {Text} from 'react-native-paper';

import {AvatarImage} from '#src/Components/Images/AvatarImage';
import {ContentPostImages} from '#src/Components/Images/ContentPostImages';
import {ContentText} from '#src/Components/Text/ContentText';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {UserBylineTag} from '#src/Components/Text/Tags/UserBylineTag';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface ModerationEditListItemProps {
  author: UserHeader;
  timestamp?: string;
  text?: string;
  images?: string[];
  bylinePrefix?: string;
}

/**
 * Compact content row used for current content and edit history: avatar, byline, relative time, text, and images.
 */
export const ModerationEditListItem = ({
  author,
  timestamp,
  text,
  images,
  bylinePrefix,
}: ModerationEditListItemProps) => {
  const {commonStyles} = useStyles();
  const openPath = useOpenPath();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        row: {
          ...commonStyles.flexRow,
        },
        body: {
          ...commonStyles.flex,
          ...commonStyles.paddingLeftSmall,
        },
        header: {
          ...commonStyles.flexRow,
          alignItems: 'flex-start',
        },
        bylineContainer: {
          ...commonStyles.flex,
        },
        time: {
          ...commonStyles.marginLeftSmall,
        },
        text: {
          ...commonStyles.marginTopSmall,
        },
        images: {
          ...commonStyles.marginTopSmall,
        },
      }),
    [commonStyles],
  );

  return (
    <View style={styles.row}>
      <TouchableOpacity onPress={() => openPath(AppPaths.userProfile(author.userID))}>
        <AvatarImage userHeader={author} small={true} />
      </TouchableOpacity>
      <View style={styles.body}>
        <View style={styles.header}>
          <View style={styles.bylineContainer}>
            <UserBylineTag
              user={author}
              prefix={bylinePrefix}
              onPress={() => openPath(AppPaths.userProfile(author.userID))}
            />
          </View>
          {!!timestamp && <RelativeTimeTag date={new Date(timestamp)} style={styles.time} />}
        </View>
        {!!text && (
          <View style={styles.text}>
            <ContentText text={text} />
          </View>
        )}
        {!!images && images.length > 0 && (
          <View style={styles.images}>
            <ContentPostImages images={images} />
          </View>
        )}
        {!text && (!images || images.length === 0) && <Text variant={'bodySmall'}>No text or images.</Text>}
      </View>
    </View>
  );
};
