import {CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';
import {CommunitySupportReportStatusHelpers} from '#src/Helpers/Enums/CommunitySupportHelpers';
import {canAccessCommunitySupport} from '#src/Libraries/CommunitySupport/CommunitySupportAccess';

describe('canAccessCommunitySupport', () => {
  it('admits role holders', () => {
    expect(canAccessCommunitySupport({hasCommunitySupport: true, hasTwitarrTeam: false})).toBe(true);
  });

  it('admits TwitarrTeam and above without the role', () => {
    expect(canAccessCommunitySupport({hasCommunitySupport: false, hasTwitarrTeam: true})).toBe(true);
  });

  it('refuses everyone else, plain moderators included', () => {
    expect(canAccessCommunitySupport({hasCommunitySupport: false, hasTwitarrTeam: false})).toBe(false);
  });
});

describe('CommunitySupportReportStatus', () => {
  it('treats new and in progress as open', () => {
    expect(CommunitySupportReportStatusHelpers.openStatuses()).toEqual([
      CommunitySupportReportStatus.new,
      CommunitySupportReportStatus.inProgress,
    ]);
    expect(CommunitySupportReportStatusHelpers.isOpen(CommunitySupportReportStatus.resolved)).toBe(false);
    expect(CommunitySupportReportStatusHelpers.isOpen(CommunitySupportReportStatus.infoOnly)).toBe(false);
  });
});
