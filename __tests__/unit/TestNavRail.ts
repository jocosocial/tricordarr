import {getPrivilegedBadgeCounts, shouldShowRailAlertDot} from '#src/Libraries/Drawer/DrawerBadges';
import {
  clampRailDragWidth,
  GESTURE_EXCLUSION_MAX_HEIGHT,
  getRailGestureExclusionRect,
  getRailOpenProgress,
  getRailSnapDuration,
  getRailSnapExpanded,
  getRailTapAction,
  getRailWidth,
  isStackAtRoot,
  RAIL_ANIMATION_MS,
  RAIL_COLLAPSED_WIDTH,
  RAIL_EXPANDED_ROW_WIDTH,
  RAIL_EXPANDED_WIDTH,
  RAIL_FLING_VELOCITY,
  RAIL_ICON_SLOT_WIDTH,
  RAIL_SNAP_MIN_MS,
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
});

describe('getRailWidth', () => {
  it('is the collapsed or expanded width', () => {
    expect(getRailWidth({expanded: false, leftInset: 0})).toBe(56);
    expect(getRailWidth({expanded: true, leftInset: 0})).toBe(256);
  });

  it('adds the left safe-area inset', () => {
    expect(getRailWidth({expanded: false, leftInset: 20})).toBe(76);
    expect(getRailWidth({expanded: true, leftInset: 20})).toBe(276);
  });
});

describe('getRailOpenProgress', () => {
  it('runs from 0 collapsed to 1 open, whatever the left inset', () => {
    expect(getRailOpenProgress(56, 0)).toBe(0);
    expect(getRailOpenProgress(156, 0)).toBe(0.5);
    expect(getRailOpenProgress(276, 20)).toBe(1);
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

describe('clampRailDragWidth', () => {
  it('follows the finger from where the drag began', () => {
    expect(clampRailDragWidth(56, 100, 0)).toBe(156);
    expect(clampRailDragWidth(256, -100, 0)).toBe(156);
  });

  it('holds the width between collapsed and expanded', () => {
    expect(clampRailDragWidth(56, -40, 0)).toBe(56);
    expect(clampRailDragWidth(256, 300, 0)).toBe(256);
  });

  it('keeps the left safe-area inset in both limits', () => {
    expect(clampRailDragWidth(76, -40, 20)).toBe(76);
    expect(clampRailDragWidth(276, 300, 20)).toBe(276);
    expect(clampRailDragWidth(76, 100, 20)).toBe(176);
  });
});

describe('getRailSnapExpanded', () => {
  it('snaps to the nearer end by the midpoint when released slowly', () => {
    expect(getRailSnapExpanded({width: 157, velocityX: 0, leftInset: 0})).toBe(true);
    expect(getRailSnapExpanded({width: 155, velocityX: 0, leftInset: 0})).toBe(false);
    expect(getRailSnapExpanded({width: 156, velocityX: 0, leftInset: 0})).toBe(false);
  });

  it('moves the midpoint with the left inset', () => {
    expect(getRailSnapExpanded({width: 170, velocityX: 0, leftInset: 20})).toBe(false);
    expect(getRailSnapExpanded({width: 177, velocityX: 0, leftInset: 20})).toBe(true);
  });

  it('goes the way a fling was thrown, whatever the position', () => {
    expect(getRailSnapExpanded({width: 70, velocityX: RAIL_FLING_VELOCITY + 1, leftInset: 0})).toBe(true);
    expect(getRailSnapExpanded({width: 240, velocityX: -(RAIL_FLING_VELOCITY + 1), leftInset: 0})).toBe(false);
  });

  it('does not treat a slow drag as a fling', () => {
    expect(getRailSnapExpanded({width: 70, velocityX: RAIL_FLING_VELOCITY, leftInset: 0})).toBe(false);
    expect(getRailSnapExpanded({width: 240, velocityX: -RAIL_FLING_VELOCITY, leftInset: 0})).toBe(true);
  });
});

describe('getRailSnapDuration', () => {
  it('takes the full duration for a full open from rest', () => {
    expect(getRailSnapDuration({fromWidth: 56, toWidth: 256, velocityX: 0})).toBe(RAIL_ANIMATION_MS);
  });

  it('scales with the distance left to travel', () => {
    expect(getRailSnapDuration({fromWidth: 156, toWidth: 256, velocityX: 0})).toBe(RAIL_ANIMATION_MS / 2);
  });

  it('finishes at least as fast as a flick towards the target', () => {
    expect(getRailSnapDuration({fromWidth: 156, toWidth: 256, velocityX: 4000})).toBe(RAIL_SNAP_MIN_MS);
    expect(getRailSnapDuration({fromWidth: 56, toWidth: 256, velocityX: 2000})).toBe(100);
  });

  it('ignores velocity away from the target', () => {
    expect(getRailSnapDuration({fromWidth: 156, toWidth: 256, velocityX: -1000})).toBe(RAIL_ANIMATION_MS / 2);
  });

  it('never goes below the minimum, and is 0 with nothing to travel', () => {
    expect(getRailSnapDuration({fromWidth: 250, toWidth: 256, velocityX: 0})).toBe(RAIL_SNAP_MIN_MS);
    expect(getRailSnapDuration({fromWidth: 256, toWidth: 256, velocityX: 0})).toBe(0);
  });
});

describe('getRailGestureExclusionRect', () => {
  it('is a 200dp band centered in a tall list, the rail wide, in pixels', () => {
    expect(getRailGestureExclusionRect({listTop: 100, listHeight: 600, railWidth: 56, density: 2})).toEqual({
      left: 0,
      top: 600,
      right: 112,
      bottom: 1000,
    });
    expect(GESTURE_EXCLUSION_MAX_HEIGHT).toBe(200);
  });

  it('takes the whole list when it is shorter than 200dp', () => {
    expect(getRailGestureExclusionRect({listTop: 50, listHeight: 120, railWidth: 256, density: 1})).toEqual({
      left: 0,
      top: 50,
      right: 256,
      bottom: 170,
    });
  });

  it('includes the safe-area inset in the width the caller passes and rounds to whole pixels', () => {
    const rect = getRailGestureExclusionRect({listTop: 0, listHeight: 301, railWidth: 80, density: 2.625});
    expect(rect).toEqual({left: 0, top: Math.round(50.5 * 2.625), right: 210, bottom: Math.round(250.5 * 2.625)});
  });

  it('is undefined until the list has a size', () => {
    expect(getRailGestureExclusionRect({listTop: 0, listHeight: 0, railWidth: 56, density: 2})).toBeUndefined();
    expect(getRailGestureExclusionRect({listTop: 0, listHeight: 300, railWidth: 0, density: 2})).toBeUndefined();
  });
});
