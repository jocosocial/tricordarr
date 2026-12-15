import React, {memo, useMemo} from 'react';

import {AvatarImage} from '#src/Components/Images/AvatarImage';
import {ContentPostImages} from '#src/Components/Images/ContentPostImages';
import {ForumPostActionsMenu} from '#src/Components/Menus/Forum/ForumPostActionsMenu';
import {ReactionBadges} from '#src/Components/Reactions/ReactionBadges';
import {FlatListItemContent} from '#src/Components/Views/Content/FlatListItemContent';
import {MessageAvatarContainerView} from '#src/Components/Views/MessageAvatarContainerView';
import {MessageView} from '#src/Components/Views/MessageView';
import {MessageViewContainer} from '#src/Components/Views/MessageViewContainer';
import {useElevation} from '#src/Context/Contexts/ElevationContext';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useForumStackNavigation} from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import type {ForumData, PostData} from '#src/Structs/ControllerStructs';
import type {ReactionTarget} from '#src/Types/Reactions';

// https://github.com/akveo/react-native-ui-kitten/issues/1167
interface ForumPostListItemProps {
  postData: PostData;
  index?: number;
  separators?: {
    highlight: () => void;
    unhighlight: () => void;
    updateProps: (select: 'leading' | 'trailing', newProps: any) => void;
  };
  enableShowInThread?: boolean;
  enablePinnedPosts?: boolean;
  forumData?: ForumData;
}

/**
 * One post in a forum post list, with its author, text and actions.
 */
const ForumPostListItemInternal = ({
  postData,
  enableShowInThread,
  enablePinnedPosts,
  forumData,
}: ForumPostListItemProps) => {
  const forumNavigation = useForumStackNavigation();
  const commonNavigation = useCommonStack();
  const openPath = useOpenPath();
  const {asPrivilegedUser} = useElevation();
  const reactionTarget = useMemo<ReactionTarget>(
    () => ({kind: 'forumPost', post: postData, forumID: forumData?.forumID}),
    [forumData?.forumID, postData],
  );

  const handleAuthorAvatarPress = () => {
    forumNavigation.push(CommonStackComponents.userProfileScreen, {
      userID: postData.author.userID,
    });
  };

  /**
   * Opens the post in its thread. Same destination as the Show in Thread menu item.
   */
  const handleShowInThread = () => {
    openPath(AppPaths.forumThreadPost(postData.postID, {asPrivilegedUser}));
  };

  /**
   * Navigates to the hashtag search screen for a tapped hashtag in the post body.
   */
  const handleHashtagPress = (tag: string) => {
    commonNavigation.push(CommonStackComponents.forumPostHashtagScreen, {
      hashtag: tag,
    });
  };

  /**
   * Navigates to the profile of a mentioned user.
   */
  const handleMentionPress = (username: string) => {
    const strippedName = username.replace('@', '');
    commonNavigation.push(CommonStackComponents.usernameProfileScreen, {
      username: strippedName,
    });
  };

  return (
    <FlatListItemContent>
      <MessageAvatarContainerView onPress={handleAuthorAvatarPress}>
        <AvatarImage userHeader={postData.author} small={true} />
      </MessageAvatarContainerView>
      <MessageViewContainer>
        <MessageView
          testID={'forumPost-message'}
          author={postData.author}
          text={postData.text}
          timestamp={new Date(postData.createdAt)}
          showAuthor={true}
          fullWidth={true}
          showByline={true}
          showFavoriteAuthor={true}
          isBookmarked={postData.isBookmarked}
          isPinned={postData.isPinned}
          reactionBadges={<ReactionBadges target={reactionTarget} />}
          onPress={enableShowInThread ? handleShowInThread : undefined}
          hashtagOnPress={handleHashtagPress}
          mentionOnPress={handleMentionPress}
          renderActionsMenu={({visible, closeMenu, anchor}) => (
            <ForumPostActionsMenu
              visible={visible}
              closeMenu={closeMenu}
              anchor={anchor}
              forumPost={postData}
              enableShowInThread={enableShowInThread}
              enablePinnedPosts={enablePinnedPosts}
              forumData={forumData}
              reactionTarget={reactionTarget}
            />
          )}
        />
        <ContentPostImages images={postData.images ?? []} />
      </MessageViewContainer>
    </FlatListItemContent>
  );
};

// https://react.dev/reference/react/memo
export const ForumPostListItem = memo(ForumPostListItemInternal);
