import {getPrivilegedBadgeCounts, shouldShowRailAlertDot} from '#src/Libraries/Drawer/DrawerBadges';
import {
  getRailTapAction,
  getRailWidth,
  isStackAtRoot,
  RAIL_COLLAPSED_WIDTH,
  RAIL_EXPANDED_ROW_WIDTH,
  RAIL_EXPANDED_WIDTH,
  RAIL_ICON_SLOT_WIDTH,
  TABLET_DRAWER_WIDTH,
  withAlpha,
} from '#src/Libraries/Layout/NavRail';
import type {UserNotificationData} from '#src/Structs/ControllerStructs';

describe('rail geometry', () => {
  it('is a 56pt rail that docks open to 256pt', () => {
    expect(RAIL_COLLAPSED_WIDTH).toBe(56);
    expect(RAIL_EXPANDED_WIDTH).toBe(256);
  });

  it('has 48pt collapsed rows and 248pt expanded rows, with a 4pt gap each side', () => {
    expect(RAIL_ICON_SLOT_WIDTH).toBe(48);
    expect(RAIL_EXPANDED_ROW_WIDTH).toBe(248);
  });

  it('keeps the tablet drawer 260pt', () => {
    expect(TABLET_DRAWER_WIDTH).toBe(260);
  });
});

describe('getRailWidth', () => {
  it('is the collapsed or expanded width', () => {
    expect(getRailWidth({expanded: false, leftInset: 0})).toBe(56);
    expect(getRailWidth({expanded: true, leftInset: 0})).toBe(256);
  });

  it('adds the left safe-area inset so the content beside it is narrowed by the live width', () => {
    expect(getRailWidth({expanded: false, leftInset: 20})).toBe(76);
    expect(getRailWidth({expanded: true, leftInset: 20})).toBe(276);
  });
});

describe('withAlpha', () => {
  it('re-expresses an rgb color at the given opacity', () => {
    expect(withAlpha('rgb(0, 101, 145)', 0.12)).toBe('rgba(0, 101, 145, 0.12)');
  });

  it('returns any other format unchanged', () => {
    expect(withAlpha('#336699', 0.5)).toBe('#336699');
  });
});

describe('getRailTapAction (rail tabs and drawer Main rows)', () => {
  it('scrolls to top when the tab is focused at its root', () => {
    expect(getRailTapAction({isFocused: true, isAtRoot: true})).toBe('scrollToTop');
  });

  it('pops to the root when the tab is focused but deep', () => {
    expect(getRailTapAction({isFocused: true, isAtRoot: false})).toBe('popToTop');
  });

  it('switches to the tab when it is not focused, however deep its stack is', () => {
    expect(getRailTapAction({isFocused: false, isAtRoot: true})).toBe('navigate');
    expect(getRailTapAction({isFocused: false, isAtRoot: false})).toBe('navigate');
  });
});

describe('isStackAtRoot', () => {
  it('treats a tab whose stack never mounted as at root', () => {
    expect(isStackAtRoot(undefined)).toBe(true);
    expect(isStackAtRoot({})).toBe(true);
  });

  it('is at root on the first route and deep after that', () => {
    expect(isStackAtRoot({index: 0, routes: [{}]})).toBe(true);
    expect(isStackAtRoot({index: 1, routes: [{}, {}]})).toBe(false);
  });

  it('is at root when the focused route is the first even with routes above it', () => {
    expect(isStackAtRoot({index: 0, routes: [{}, {}]})).toBe(true);
  });
});

const notificationData = (over: Record<string, unknown>) => over as unknown as UserNotificationData;
const everyone = {canAccessCommunitySupport: true, hasModerator: true, hasTwitarrTeam: true};

describe('getPrivilegedBadgeCounts', () => {
  it('is zero with no data', () => {
    expect(getPrivilegedBadgeCounts(undefined, everyone)).toEqual({communitySupport: 0, moderator: 0, serverAdmin: 0});
  });

  it('sums the counts behind each row', () => {
    const data = notificationData({
      communitySupportData: {openReportCount: 1, newForumMentionCount: 2, newSeamailMessageCount: 3},
      moderatorData: {
        openReportCount: 4,
        newModeratorForumMentionCount: 5,
        newModeratorSeamailMessageCount: 6,
        newTTForumMentionCount: 7,
      },
    });
    expect(getPrivilegedBadgeCounts(data, everyone)).toEqual({communitySupport: 6, moderator: 15, serverAdmin: 7});
  });

  it('counts a row the user cannot see as zero', () => {
    const data = notificationData({
      communitySupportData: {openReportCount: 1, newForumMentionCount: 0, newSeamailMessageCount: 0},
      moderatorData: {
        openReportCount: 1,
        newModeratorForumMentionCount: 0,
        newModeratorSeamailMessageCount: 0,
        newTTForumMentionCount: 1,
      },
    });
    expect(
      getPrivilegedBadgeCounts(data, {canAccessCommunitySupport: false, hasModerator: false, hasTwitarrTeam: false}),
    ).toEqual({communitySupport: 0, moderator: 0, serverAdmin: 0});
  });
});

describe('shouldShowRailAlertDot', () => {
  it('is hidden when every privileged badge is zero', () => {
    expect(shouldShowRailAlertDot({communitySupport: 0, moderator: 0, serverAdmin: 0})).toBe(false);
  });

  it.each([
    {communitySupport: 1, moderator: 0, serverAdmin: 0},
    {communitySupport: 0, moderator: 1, serverAdmin: 0},
    {communitySupport: 0, moderator: 0, serverAdmin: 1},
  ])('shows when any one is non-zero: %o', counts => {
    expect(shouldShowRailAlertDot(counts)).toBe(true);
  });
});
