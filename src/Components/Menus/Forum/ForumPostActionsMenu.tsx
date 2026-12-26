import React, {type ReactNode} from 'react';
import {Divider, Menu} from 'react-native-paper';

import {ForumPostActionsDeleteItem} from '#src/Components/Menus/Forum/Items/ForumPostActionsDeleteItem';
import {ForumPostActionsFavoriteItem} from '#src/Components/Menus/Forum/Items/ForumPostActionsFavoriteItem';
import {ForumPostActionsModerateItem} from '#src/Components/Menus/Forum/Items/ForumPostActionsModerateItem';
import {ForumPostActionsPinItem} from '#src/Components/Menus/Forum/Items/ForumPostActionsPinItem';
import {ForumPostActionsReplyItem} from '#src/Components/Menus/Forum/Items/ForumPostActionsReplyItem';
import {ForumPostActionsReportItem} from '#src/Components/Menus/Forum/Items/ForumPostActionsReportItem';
import {ForumPostActionsShowThreadItem} from '#src/Components/Menus/Forum/Items/ForumPostActionsShowThreadItem';
import {ReactionMenuItem} from '#src/Components/Menus/Items/ReactionMenuItem';
import {ShareMenuItem} from '#src/Components/Menus/Items/ShareMenuItem';
import {MenuContextBridge, useMenuContextBridge} from '#src/Components/Menus/MenuContextBridge';
import {PrivilegedMenuGroup} from '#src/Components/Menus/PrivilegedMenuGroup';
import {useForumComposer} from '#src/Context/Contexts/ForumComposerContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {AppIcons} from '#src/Enums/Icons';
import {useMenuBottomInset} from '#src/Hooks/Menu/useMenuBottomInset';
import {useClipboard} from '#src/Hooks/UI/useClipboard';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {ShareContentType} from '#src/Libraries/Sharing';
import type {ForumData, PostData} from '#src/Structs/ControllerStructs';
import type {ReactionTarget} from '#src/Types/Reactions';

interface ForumPostActionsMenuProps {
  visible: boolean;
  closeMenu: () => void;
  anchor: ReactNode;
  forumPost: PostData;
  enableShowInThread?: boolean;
  enablePinnedPosts?: boolean;
  forumData?: ForumData;
  /** The post as a reaction target, built once by the list row. */
  reactionTarget: ReactionTarget;
}

/**
 * Long-press actions menu for a forum post, anchored on the element passed in as `anchor`.
 */
export const ForumPostActionsMenu = ({
  visible,
  closeMenu,
  anchor,
  forumPost,
  enableShowInThread,
  enablePinnedPosts,
  forumData,
  reactionTarget,
}: ForumPostActionsMenuProps) => {
  const {currentUserID} = useSession();
  const {hasModerator} = usePrivilege();
  const bridged = useMenuContextBridge();
  const bottomInset = useMenuBottomInset();
  const bySelf = currentUserID === forumPost.author.userID;
  const openPath = useOpenPath();
  const {setString} = useClipboard();
  // Undefined outside a thread composer. Replying to yourself would tag yourself, and Swiftarr
  // drops self-mentions (`userDidntMentionSelf` in ForumController), so there is nothing to gain.
  const composer = useForumComposer();
  const showReply = !!composer && !bySelf;

  // The thread's creator pins with the usual pin icon, even when they are also a moderator. Everyone else who can pin
  // does so only as a moderator, and that item lives in the moderator group.
  const isThreadCreator = !!forumData && forumData.creator.userID === currentUserID;
  const showCreatorPin = !!enablePinnedPosts && isThreadCreator;
  const showModeratorPin = !!enablePinnedPosts && hasModerator && !isThreadCreator;

  /**
   * closeMenu comes from the instance established in MessageView so we need to drill
   * that through.
   */
  return (
    <Menu bottomInset={bottomInset} visible={visible} onDismiss={closeMenu} anchor={anchor}>
      <MenuContextBridge bridged={bridged}>
        {/* Interactions. Never empty: React, Favorite and Report always show, so it is the menu's first group. */}
        {showReply && <ForumPostActionsReplyItem forumPost={forumPost} closeMenu={closeMenu} />}
        <ReactionMenuItem target={reactionTarget} closeMenu={closeMenu} />
        <ForumPostActionsFavoriteItem forumPost={forumPost} forumData={forumData} closeMenu={closeMenu} />
        {showCreatorPin && (
          <ForumPostActionsPinItem forumPost={forumPost} forumData={forumData} closeMenu={closeMenu} />
        )}
        <ForumPostActionsReportItem forumPost={forumPost} closeMenu={closeMenu} />
        {bySelf && (
          <>
            <Divider bold={true} />
            <Menu.Item
              dense={false}
              leadingIcon={AppIcons.edit}
              title={'Edit'}
              onPress={() => {
                closeMenu();
                openPath(AppPaths.forumPostEdit(forumPost.postID));
              }}
            />
            <ForumPostActionsDeleteItem forumPost={forumPost} forumData={forumData} closeMenu={closeMenu} />
          </>
        )}
        <PrivilegedMenuGroup trailingDivider={false}>
          {showModeratorPin && (
            <ForumPostActionsPinItem forumPost={forumPost} forumData={forumData} closeMenu={closeMenu} moderatorOnly />
          )}
          {hasModerator && <ForumPostActionsModerateItem forumPost={forumPost} closeMenu={closeMenu} />}
        </PrivilegedMenuGroup>
        <Divider bold={true} />
        {enableShowInThread && <ForumPostActionsShowThreadItem forumPost={forumPost} closeMenu={closeMenu} />}
        <Menu.Item
          dense={false}
          leadingIcon={AppIcons.copy}
          title={'Copy'}
          onPress={() => {
            setString(forumPost.text);
            closeMenu();
          }}
        />
        <ShareMenuItem
          contentType={ShareContentType.forumPost}
          contentID={forumPost.postID}
          contentText={forumPost.text}
          closeMenu={closeMenu}
        />
      </MenuContextBridge>
    </Menu>
  );
};
