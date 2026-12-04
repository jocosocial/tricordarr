import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';

export const PostAsCommunitySupportHelpTopicView = () => {
  return (
    <HelpTopicView title={'Post as CommunitySupport'} icon={AppIcons.communitySupport}>
      Toggle posting as the shared CommunitySupport account. This option is only available if you are on the Community
      Support team or have TwitarrTeam privileges.
    </HelpTopicView>
  );
};
