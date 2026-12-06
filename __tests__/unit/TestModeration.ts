jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

jest.mock('@react-navigation/native', () => ({
  useNavigation: jest.fn(),
  useRoute: jest.fn(),
}));

jest.mock('@react-navigation/stack', () => ({
  StackNavigationProp: {},
}));

import {filterByClosed, getStatusLabel, groupsFromReports} from '#src/Context/Providers/ModerationProvider';
import {ContentModerationStatus} from '#src/Enums/ContentModerationStatus';
import {FezType} from '#src/Enums/FezType';
import {ModeratorActionType} from '#src/Enums/ModeratorActionType';
import {ReportType} from '#src/Enums/ReportType';
import {ContentModerationStatusHelpers} from '#src/Helpers/Enums/ContentModerationStatusHelpers';
import {ModeratorActionTypeHelpers} from '#src/Helpers/Enums/ModeratorActionTypeHelpers';
import {ReportTypeHelpers} from '#src/Helpers/Enums/ReportTypeHelpers';
import {
  FORUM_QUARANTINED_TITLE,
  forumDataFromModeration,
  publicFezField,
  publicForumTitle,
} from '#src/Libraries/Moderation/Content';
import {isClosedReportsParam} from '#src/Libraries/Moderation/ModerationStateContext';
import {parseDeepLinkUrl} from '#src/Libraries/RouteDefinitions';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {
  getFezModerationCacheKeys,
  getFezPostModerationCacheKeys,
  getForumModerationCacheKeys,
  getForumPostModerationCacheKeys,
  getMicroKaraokeModerationCacheKeys,
  getModerationLogCacheKeys,
  getPhotostreamModerationCacheKeys,
  getPrivateEventModerationCacheKeys,
  getProfileModerationCacheKeys,
  getQuartermasterModerationCacheKeys,
  getUserModerationCacheKeys,
} from '#src/Queries/Moderation/ModerationCacheKeys';
import type {ForumModerationData, ReportModerationData, UserHeader} from '#src/Structs/ControllerStructs';

const author: UserHeader = {
  userID: 'author-1',
  username: 'reporter',
};

const reportedUser: UserHeader = {
  userID: 'user-1',
  username: 'target',
};

const report = (
  overrides: Partial<ReportModerationData> &
    Pick<ReportModerationData, 'id' | 'reportedID' | 'isClosed' | 'creationTime'>,
): ReportModerationData => {
  return {
    type: ReportType.forumPost,
    reportedUser,
    author,
    updateTime: overrides.creationTime,
    ...overrides,
  };
};

describe('ReportContentGroup.groupsFromReports', () => {
  it('groups reports for the same content and keeps the earliest firstReport', () => {
    const reports = [
      report({
        id: 'r2',
        reportedID: 'post-1',
        isClosed: false,
        creationTime: '2026-03-02T12:00:00.000Z',
      }),
      report({
        id: 'r1',
        reportedID: 'post-1',
        isClosed: true,
        creationTime: '2026-03-01T12:00:00.000Z',
      }),
      report({
        id: 'r3',
        reportedID: 'post-2',
        isClosed: false,
        creationTime: '2026-03-03T12:00:00.000Z',
      }),
    ];

    const groups = groupsFromReports(reports);
    expect(groups).toHaveLength(2);
    expect(groups[0].reportedID).toBe('post-1');
    expect(groups[0].reports).toHaveLength(2);
    expect(groups[0].openCount).toBe(1);
    expect(groups[0].firstReport.id).toBe('r1');
    expect(groups[1].reportedID).toBe('post-2');
  });
});

describe('ReportContentGroup.filterByClosed', () => {
  it('keeps groups with remaining open reports on the open list', () => {
    const groups = groupsFromReports([
      report({
        id: 'open',
        reportedID: 'a',
        isClosed: false,
        creationTime: '2026-03-01T00:00:00.000Z',
      }),
      report({
        id: 'closed',
        reportedID: 'b',
        isClosed: true,
        creationTime: '2026-03-01T00:00:00.000Z',
      }),
    ]);
    expect(filterByClosed(groups, false).map(group => group.reportedID)).toEqual(['a']);
    expect(filterByClosed(groups, true).map(group => group.reportedID)).toEqual(['b']);
  });
});

describe('ReportContentGroup.getStatusLabel', () => {
  it('summarizes a single open report', () => {
    const [group] = groupsFromReports([
      report({
        id: 'open',
        reportedID: 'a',
        isClosed: false,
        creationTime: '2026-03-01T00:00:00.000Z',
      }),
    ]);
    expect(getStatusLabel(group)).toBe('1 open report by @reporter');
  });
});

describe('isClosedReportsParam', () => {
  it('accepts boolean and deep-link string values', () => {
    expect(isClosedReportsParam(true)).toBe(true);
    expect(isClosedReportsParam('closed')).toBe(true);
    expect(isClosedReportsParam('true')).toBe(true);
    expect(isClosedReportsParam(false)).toBe(false);
    expect(isClosedReportsParam(undefined)).toBe(false);
  });
});

describe('ContentModerationStatusHelpers.getApiParameter', () => {
  it('maps reviewed to the setstate path segment', () => {
    expect(ContentModerationStatusHelpers.getApiParameter(ContentModerationStatus.modReviewed)).toBe('reviewed');
    expect(ContentModerationStatusHelpers.getApiParameter(ContentModerationStatus.normal)).toBe('normal');
    expect(ContentModerationStatusHelpers.getApiParameter(ContentModerationStatus.quarantined)).toBe('quarantined');
    expect(ContentModerationStatusHelpers.getApiParameter(ContentModerationStatus.locked)).toBe('locked');
  });
});

describe('ReportTypeHelpers.getLabel', () => {
  it('returns short labels used in lists', () => {
    expect(ReportTypeHelpers.getLabel(ReportType.forumPost)).toBe('Forum Post');
    expect(ReportTypeHelpers.getLabel(ReportType.fez)).toBe('LFG');
    expect(ReportTypeHelpers.getLabel(ReportType.fezPost)).toBe('Chat Post');
    expect(ReportTypeHelpers.getLabel(ReportType.privateEvent)).toBe('Private Event');
    expect(ReportTypeHelpers.getLabel(ReportType.streamPhoto)).toBe('Photostream Photo');
  });
});

describe('forumDataFromModeration', () => {
  it('keeps the original title for a quarantined thread', () => {
    const data: ForumModerationData = {
      forumID: 'forum-1',
      categoryID: 'cat-1',
      creator: reportedUser,
      title: 'Actual reported title',
      createdAt: '2026-03-01T00:00:00.000Z',
      moderationStatus: ContentModerationStatus.quarantined,
      isDeleted: false,
      edits: [],
      reports: [],
    };
    expect(forumDataFromModeration(data).title).toBe('Actual reported title');
  });
});

describe('publicForumTitle', () => {
  it('returns the quarantine placeholder when content is hidden', () => {
    expect(publicForumTitle('Actual title', ContentModerationStatus.quarantined)).toBe(FORUM_QUARANTINED_TITLE);
    expect(publicForumTitle('Actual title', ContentModerationStatus.autoQuarantined)).toBe(FORUM_QUARANTINED_TITLE);
  });

  it('returns the real title when content is visible', () => {
    expect(publicForumTitle('Actual title', ContentModerationStatus.normal)).toBe('Actual title');
    expect(publicForumTitle('Actual title', ContentModerationStatus.modReviewed)).toBe('Actual title');
    expect(publicForumTitle('Actual title', ContentModerationStatus.locked)).toBe('Actual title');
  });
});

describe('moderation cache keys', () => {
  it('lists only /mod keys for a fez, never a public fez list or detail', () => {
    const keys = getFezModerationCacheKeys('fez-1');
    expect(keys).toEqual([['/mod/reports'], ['/mod/fez/fez-1']]);
  });

  it('lists only the reports when no content ID is known', () => {
    expect(getForumPostModerationCacheKeys()).toEqual([['/mod/reports']]);
  });

  it('keeps every moderation key list inside /mod', () => {
    const lists = [
      getForumPostModerationCacheKeys('1'),
      getForumModerationCacheKeys('f'),
      getFezModerationCacheKeys('f'),
      getFezPostModerationCacheKeys('1'),
      getProfileModerationCacheKeys('u'),
      getUserModerationCacheKeys('u'),
      getPhotostreamModerationCacheKeys('p'),
      getPrivateEventModerationCacheKeys('e'),
      getQuartermasterModerationCacheKeys('q'),
      getMicroKaraokeModerationCacheKeys(3),
      getModerationLogCacheKeys(),
    ];
    for (const key of lists.flat()) {
      expect(String(key[0]).startsWith('/mod/')).toBe(true);
    }
  });

  it('adds the song and snippet views for a Micro Karaoke song', () => {
    expect(getMicroKaraokeModerationCacheKeys(3)).toEqual([
      ['/mod/microkaraoke/songlist'],
      ['/mod/microkaraoke/song/3'],
      ['/mod/microkaraoke/snippets/3'],
      ['/mod/reports'],
    ]);
  });
});

describe('publicFezField', () => {
  it('returns the type-specific placeholder when content is hidden', () => {
    expect(publicFezField('Actual title', ContentModerationStatus.quarantined, FezType.activity)).toBe(
      'LFG is under moderator review',
    );
    expect(publicFezField('Actual title', ContentModerationStatus.autoQuarantined, FezType.open)).toBe(
      'Seamail is under moderator review',
    );
    expect(publicFezField('Deck 3', ContentModerationStatus.quarantined, FezType.privateEvent)).toBe(
      'Private Event is under moderator review',
    );
  });

  it('returns the real value when content is visible', () => {
    expect(publicFezField('Actual title', ContentModerationStatus.normal, FezType.activity)).toBe('Actual title');
    expect(publicFezField('Actual info', ContentModerationStatus.modReviewed, FezType.open)).toBe('Actual info');
    expect(publicFezField(undefined, ContentModerationStatus.locked, FezType.privateEvent)).toBeUndefined();
  });
});

describe('ModeratorActionTypeHelpers.isAccountAction', () => {
  it('is true for access-level and temp-quarantine actions', () => {
    expect(ModeratorActionTypeHelpers.isAccountAction(ModeratorActionType.accessLevelBanned)).toBe(true);
    expect(ModeratorActionTypeHelpers.isAccountAction(ModeratorActionType.accessLevelVerified)).toBe(true);
    expect(ModeratorActionTypeHelpers.isAccountAction(ModeratorActionType.tempQuarantine)).toBe(true);
    expect(ModeratorActionTypeHelpers.isAccountAction(ModeratorActionType.tempQuarantineCleared)).toBe(true);
  });

  it('is false for profile-content actions', () => {
    expect(ModeratorActionTypeHelpers.isAccountAction(ModeratorActionType.quarantine)).toBe(false);
    expect(ModeratorActionTypeHelpers.isAccountAction(ModeratorActionType.lock)).toBe(false);
    expect(ModeratorActionTypeHelpers.isAccountAction(ModeratorActionType.edit)).toBe(false);
    expect(ModeratorActionTypeHelpers.isAccountAction(undefined)).toBe(false);
  });
});

describe('moderator deep links', () => {
  it('parses hub, reports, and per-content moderate paths', () => {
    expect(parseDeepLinkUrl('moderator')).toEqual({
      screen: CommonStackComponents.moderatorHomeScreen,
    });
    expect(parseDeepLinkUrl('reports')).toEqual({
      screen: CommonStackComponents.moderatorReportsScreen,
    });
    expect(parseDeepLinkUrl('reports/closed')).toEqual({
      screen: CommonStackComponents.moderatorReportsScreen,
      params: {closed: 'closed'},
    });
    expect(parseDeepLinkUrl('moderate/forumpost/abc')).toEqual({
      screen: CommonStackComponents.moderateForumPostScreen,
      params: {id: 'abc'},
    });
    expect(parseDeepLinkUrl('moderate/lfg/fez-1')).toEqual({
      screen: CommonStackComponents.moderateLfgScreen,
      params: {id: 'fez-1'},
    });
    expect(parseDeepLinkUrl('moderator/guide')).toEqual({
      screen: CommonStackComponents.moderatorGuideScreen,
    });
  });
});
