import {ReportType} from '#src/Enums/ReportType';
import {AppPaths} from '#src/Libraries/AppPaths';

/**
 * The path of the native moderation screen for a piece of content, for `openPath`.
 * Twarrts are not implemented in the app, so they fall back to the site UI.
 *
 * @param type What kind of content it is.
 * @param id The content's ID.
 */
export const getModerateScreenPath = (type: ReportType, id: string): string => {
  switch (type) {
    case ReportType.twarrt:
      return AppPaths.siteUI({resource: 'twarrt', id, moderate: true});
    case ReportType.forumPost:
      return AppPaths.moderateForumPost(id);
    case ReportType.forum:
      return AppPaths.moderateForumThread(id);
    case ReportType.fez:
      return AppPaths.moderateLfg(id);
    case ReportType.fezPost:
      return AppPaths.moderateFezPost(id);
    case ReportType.userProfile:
      return AppPaths.moderateProfile(id);
    case ReportType.mkSong:
    case ReportType.mkSongSnippet:
      return AppPaths.moderateMicroKaraokeSong(id);
    case ReportType.streamPhoto:
      return AppPaths.moderatePhotostream(id);
    case ReportType.privateEvent:
      return AppPaths.moderatePrivateEvent(id);
    case ReportType.quartermasterItem:
      return AppPaths.moderateQuartermaster(id);
  }
};

/**
 * Resource names previously used by ModerateMenuItem / site UI moderate URLs.
 */
export type ModerateResource =
  | 'forum'
  | 'forumpost'
  | 'photostream'
  | 'lfg'
  | 'fezpost'
  | 'userprofile'
  | 'user'
  | 'personalevent'
  | 'twarrt'
  | 'quartermaster';

/**
 * Maps site-UI moderate resource names to the path of the native screen, for `openPath`.
 *
 * @param resource The site UI's name for the kind of content.
 * @param id The content's ID.
 */
export const getModerateResourcePath = (resource: ModerateResource, id: string): string => {
  switch (resource) {
    case 'forum':
      return getModerateScreenPath(ReportType.forum, id);
    case 'forumpost':
      return getModerateScreenPath(ReportType.forumPost, id);
    case 'photostream':
      return getModerateScreenPath(ReportType.streamPhoto, id);
    case 'lfg':
      return getModerateScreenPath(ReportType.fez, id);
    case 'fezpost':
      return getModerateScreenPath(ReportType.fezPost, id);
    case 'userprofile':
      return getModerateScreenPath(ReportType.userProfile, id);
    case 'user':
      return AppPaths.moderateUser(id);
    case 'personalevent':
      return getModerateScreenPath(ReportType.privateEvent, id);
    case 'twarrt':
      return getModerateScreenPath(ReportType.twarrt, id);
    case 'quartermaster':
      return getModerateScreenPath(ReportType.quartermasterItem, id);
  }
};
