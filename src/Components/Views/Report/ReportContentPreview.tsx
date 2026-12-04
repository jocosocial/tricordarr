import React, {useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {FezCard} from '#src/Components/Cards/Schedule/FezCard';
import {APIImage} from '#src/Components/Images/APIImage';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {FezPostListItem} from '#src/Components/Lists/Items/Fez/FezPostListItem';
import {ForumPostListItem} from '#src/Components/Lists/Items/Forum/ForumPostListItem';
import {PhotostreamListItem} from '#src/Components/Lists/Items/Photostream/PhotostreamListItem';
import {UserListItem} from '#src/Components/Lists/Items/User/UserListItem';
import {ListItem} from '#src/Components/Lists/ListItem';
import {UserBylineTag} from '#src/Components/Text/Tags/UserBylineTag';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {QuartermasterCategoryHelpers} from '#src/Helpers/Enums/QuartermasterCategoryHelpers';
import type {ReportContent} from '#src/Libraries/Moderation/ReportContent';
import type {ForumData} from '#src/Structs/ControllerStructs';

interface ReportContentPreviewProps {
  content: ReportContent;
}

/**
 * Forum-thread row for the report preview: title and creator, like the moderate-forum preview.
 */
const ForumThreadPreview = ({forum}: {forum: ForumData}) => {
  const {commonStyles} = useStyles();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        item: commonStyles.paddingRightSmall,
        content: commonStyles.paddingLeftSmall,
        title: commonStyles.bold,
      }),
    [commonStyles],
  );
  const getDescription = useCallback(
    () => (
      <Text variant={'bodyMedium'}>
        Created by <UserBylineTag user={forum.creator} includePronoun={false} variant={'bodyMedium'} />
      </Text>
    ),
    [forum.creator],
  );

  return (
    <ListItem
      style={styles.item}
      title={forum.title}
      titleStyle={styles.title}
      titleNumberOfLines={0}
      description={getDescription}
      contentStyle={styles.content}
    />
  );
};

/**
 * Shows the content being reported the way it looks elsewhere in the app, mirroring the Content section of the
 * moderate screens. Interaction is disabled; it is only there so the reporter can confirm what they are reporting.
 */
export const ReportContentPreview = ({content}: ReportContentPreviewProps) => {
  const {commonStyles} = useStyles();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        post: {
          ...commonStyles.paddingHorizontalSmall,
          ...commonStyles.paddingTopSmall,
          ...commonStyles.paddingBottomSmall,
        },
      }),
    [commonStyles],
  );

  switch (content.kind) {
    case 'forumPost':
      return (
        <View style={styles.post}>
          <ForumPostListItem postData={content.data} enableShowInThread={false} />
        </View>
      );
    case 'forum':
      return <ForumThreadPreview forum={content.data} />;
    case 'fez':
      return (
        <PaddedContentView padTop={true}>
          <FezCard fez={content.data} showDay={true} disabled={true} showDescription={true} />
        </PaddedContentView>
      );
    case 'fezPost':
      return <FezPostListItem fezPost={content.data} fullWidth={true} />;
    case 'photostream':
      return <PhotostreamListItem item={content.data} hideMenuButton={true} />;
    case 'user':
      return <UserListItem userHeader={content.data} />;
    case 'quartermaster':
      return (
        <View>
          <DataFieldListItem title={'Item'} description={content.data.itemName} />
          <DataFieldListItem
            title={'Category'}
            description={QuartermasterCategoryHelpers.getLabel(content.data.category)}
          />
          {content.data.itemDescription ? (
            <DataFieldListItem title={'Description'} description={content.data.itemDescription} />
          ) : null}
          {content.data.image ? <APIImage path={content.data.image} mode={'scaledimage'} /> : null}
        </View>
      );
  }
};
