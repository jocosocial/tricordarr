import {ReportType} from '#src/Enums/ReportType';

/**
 * Short label for lists such as "Open Reports" and the moderator log.
 */
const getLabel = (type?: ReportType): string => {
  switch (type) {
    case ReportType.forum:
      return 'Forum Thread';
    case ReportType.forumPost:
      return 'Forum Post';
    case ReportType.twarrt:
      return 'twarrt';
    case ReportType.userProfile:
      return 'User Profile';
    case ReportType.fez:
      return 'LFG';
    case ReportType.fezPost:
      return 'Chat Post';
    case ReportType.mkSong:
      return 'Micro Karaoke Song';
    case ReportType.mkSongSnippet:
      return 'Micro Karaoke Snippet';
    case ReportType.streamPhoto:
      return 'Photostream Photo';
    case ReportType.privateEvent:
      return 'Private Event';
    case ReportType.quartermasterItem:
      return 'Quartermaster Item';
    default:
      return type ?? 'content';
  }
};

/**
 * Display helpers for reported entity types.
 */
export const ReportTypeHelpers = {
  getLabel,
} as const;
