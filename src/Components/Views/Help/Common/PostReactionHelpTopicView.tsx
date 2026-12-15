import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';

/** Help for the React menu item and the reaction badges it produces, shared by forum and chat posts. */
export const PostReactionHelpTopicView = () => {
  return (
    <HelpTopicView title={'React'} icon={AppIcons.react}>
      React to someone else's post with an emoji. Reactions appear as badges under the post. Tap a badge to add or
      remove your own reaction, or long-press it to see who reacted. The button after the badges picks a different
      emoji.
    </HelpTopicView>
  );
};
