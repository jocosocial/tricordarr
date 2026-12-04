import {ServerRollupCountType} from '#src/Enums/ServerRollupCountType';

/**
 * Labels and the ordered list of server rollup count types.
 */
export const ServerRollupCountTypeHelpers = {
  /**
   * User-readable name for each rollup row, matching Swiftarr SiteAdminController.
   */
  getLabel: (countType: ServerRollupCountType): string => {
    switch (countType) {
      case ServerRollupCountType.user:
        return 'Users';
      case ServerRollupCountType.profileEdit:
        return 'Profile Edits';
      case ServerRollupCountType.userNote:
        return 'User Notes';
      case ServerRollupCountType.alertword:
        return 'Alert Words';
      case ServerRollupCountType.muteword:
        return 'Mute Words';
      case ServerRollupCountType.photoStream:
        return 'Photo Stream Photos';
      case ServerRollupCountType.lfg:
        return 'LFGs';
      case ServerRollupCountType.lfgParticipant:
        return 'LFG Participants';
      case ServerRollupCountType.lfgPost:
        return 'LFG Posts';
      case ServerRollupCountType.seamail:
        return 'Seamails';
      case ServerRollupCountType.seamailPost:
        return 'Seamail Posts';
      case ServerRollupCountType.privateEvent:
        return 'Private Events';
      case ServerRollupCountType.personalEvent:
        return 'Personal Events';
      case ServerRollupCountType.forum:
        return 'Forum Threads';
      case ServerRollupCountType.forumPost:
        return 'Forum Posts';
      case ServerRollupCountType.forumPostEdit:
        return 'Forum Post Edits';
      case ServerRollupCountType.forumPostLike:
        return 'Forum Post Likes';
      case ServerRollupCountType.karaokePlayedSong:
        return 'Karaoke Played Songs';
      case ServerRollupCountType.microKaraokeSnippet:
        return 'Micro Karaoke Snippets';
      case ServerRollupCountType.userFavorite:
        return 'User Favorites';
      case ServerRollupCountType.eventFavorite:
        return 'Event Favorites';
      case ServerRollupCountType.forumFavorite:
        return 'Forum Favorites';
      case ServerRollupCountType.forumPostFavorite:
        return 'Forum Post Favorites';
      case ServerRollupCountType.boardgameFavorite:
        return 'Boardgame Favorites';
      case ServerRollupCountType.karaokeFavorite:
        return 'Karaoke Song Favorites';
      case ServerRollupCountType.report:
        return 'Moderation Reports';
      case ServerRollupCountType.moderationAction:
        return 'Moderation Actions';
      case ServerRollupCountType.quartermasterItem:
        return 'Quartermastarr Items';
      case ServerRollupCountType.quartermasterItemEdit:
        return 'Quartermastarr Item Edits';
    }
  },

  /**
   * Every count type, in enum order.
   */
  all: Object.values(ServerRollupCountType).filter(
    (value): value is ServerRollupCountType => typeof value === 'number',
  ),
} as const;
