import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';

interface FavoriteUsersHelpTopicViewProps {
  forListScreen?: boolean;
  /** Leaves out what can't be done until we're on board. */
  forPreRegistration?: boolean;
}

/**
 * Help topic for favoriting users.
 */
export const FavoriteUsersHelpTopicView = ({
  forListScreen = true,
  forPreRegistration = false,
}: FavoriteUsersHelpTopicViewProps = {}) => {
  if (forPreRegistration) {
    return (
      <HelpTopicView title={'Favorite Users'} icon={AppIcons.userFavorite}>
        Keep a list of your favorite users. Favoriting a user allows them to call you with KrakenTalk™ once we're on
        board.
      </HelpTopicView>
    );
  }

  return (
    <HelpTopicView title={forListScreen ? 'Favorite Users' : 'Favorite User'} icon={AppIcons.userFavorite}>
      {forListScreen && 'View and manage your list of favorite users. '}
      Favoriting a user allows them to call you with KrakenTalk™.
      {forListScreen &&
        ' Swipe a user to Seamail, Call, or schedule an Event with them, or to Remove them from your favorites.'}{' '}
      Long-press to select multiple users.
    </HelpTopicView>
  );
};
