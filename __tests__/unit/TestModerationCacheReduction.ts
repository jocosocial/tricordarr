import {ReportType} from '#src/Enums/ReportType';
import {applyOpenReportDelta, countNewReports} from '#src/Libraries/Moderation/ModerationCacheReduction';
import type {ReportModerationData, UserHeader, UserNotificationData} from '#src/Structs/ControllerStructs';

const user: UserHeader = {userID: 'u', username: 'target'};

const makeReport = (id: string, overrides: Partial<ReportModerationData> = {}): ReportModerationData => ({
  id,
  type: ReportType.forumPost,
  reportedID: '1',
  reportedUser: user,
  author: user,
  isClosed: false,
  creationTime: '2026-01-01T00:00:00Z',
  updateTime: '2026-01-01T00:00:00Z',
  ...overrides,
});

const makeNotifications = (openReportCount?: number): UserNotificationData =>
  ({
    moderatorData:
      openReportCount === undefined
        ? undefined
        : {
            openReportCount,
            newModeratorSeamailMessageCount: 0,
            newTTSeamailMessageCount: 0,
            newModeratorForumMentionCount: 0,
            newTTForumMentionCount: 0,
          },
  }) as UserNotificationData;

describe('countNewReports', () => {
  it('counts only reports that are neither closed nor already taken', () => {
    const reports = [
      makeReport('a'),
      makeReport('b', {isClosed: true}),
      makeReport('c', {handledBy: user}),
      makeReport('d'),
    ];
    expect(countNewReports(reports)).toBe(2);
  });

  it('is zero for no reports', () => {
    expect(countNewReports([])).toBe(0);
  });
});

describe('applyOpenReportDelta', () => {
  it('adds the delta to the moderator open report count', () => {
    expect(applyOpenReportDelta(makeNotifications(5), -2).moderatorData?.openReportCount).toBe(3);
  });

  it('clamps at zero', () => {
    expect(applyOpenReportDelta(makeNotifications(1), -4).moderatorData?.openReportCount).toBe(0);
  });

  it('returns the same reference for a zero delta or a user without moderator data', () => {
    const withData = makeNotifications(5);
    expect(applyOpenReportDelta(withData, 0)).toBe(withData);
    const without = makeNotifications();
    expect(applyOpenReportDelta(without, -1)).toBe(without);
  });
});
