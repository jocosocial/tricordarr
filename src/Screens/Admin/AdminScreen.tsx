import React, {useEffect} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {PrivilegedUserAccounts} from '#src/Enums/UserAccessLevel';
import {useAdminAccess} from '#src/Hooks/Admin/useAdminAccess';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useEmptyListPane} from '#src/Navigation/Split/Panes';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';

/**
 * The Server Admin menu. On a tablet with room for two panes it is the list pane, and the page picked from it opens
 * beside it.
 */
export const AdminScreen = () => {
  const {hasTwitarrTeam} = usePrivilege();
  // Without access there is nothing to pick, so the pane beside it doesn't ask for a pick.
  useEmptyListPane(!hasTwitarrTeam);
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminScreenInner />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

/**
 * Server Admin hub, grouped to match Swiftarr's `/admin` root: Communication, Configuration, and Data Loading. Every
 * row opens by `navPath`, so the row of the page open beside the menu can be marked.
 */
const AdminScreenInner = () => {
  const navigation = useCommonStack();
  const access = useAdminAccess();
  const {data: userNotificationData} = useUserNotificationDataQuery();
  const getNavButtons = useAdminHeaderButtons();

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const ttSeamailCount = userNotificationData?.moderatorData?.newTTSeamailMessageCount ?? 0;
  const ttMentionCount = userNotificationData?.moderatorData?.newTTForumMentionCount ?? 0;

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        {access.canManageAnnouncements && (
          <RowGroup title={'Communication'}>
            <NavigationListItem
              bold={true}
              title={'Announcements'}
              description={'Create, edit, and delete system-wide announcements.'}
              navPath={AppPaths.adminAnnouncements()}
            />
            <NavigationListItem
              bold={true}
              title={'Daily Themes'}
              description={'Set info for theme days, including explanatory text and pictures.'}
              navPath={AppPaths.dailyThemes()}
            />
            <NavigationListItem
              bold={true}
              title={'TwitarrTeam Seamail'}
              description={
                ttSeamailCount ? `Seamail to @twitarrteam. ${ttSeamailCount} new.` : 'Seamail to @twitarrteam.'
              }
              navPath={AppPaths.seamailList({asPrivilegedUser: PrivilegedUserAccounts.TwitarrTeam, noDrawer: true})}
            />
            <NavigationListItem
              bold={true}
              title={'TwitarrTeam Forum Mentions'}
              description={
                ttMentionCount
                  ? `Mentions of @twitarrteam in forum posts. ${ttMentionCount} new.`
                  : 'Mentions of @twitarrteam in forum posts.'
              }
              navPath={AppPaths.forumPostMentions({asPrivilegedUser: PrivilegedUserAccounts.TwitarrTeam})}
            />
            <NavigationListItem
              bold={true}
              title={'Event Feedback'}
              description={'Print room signs, view host reports, and download CSV.'}
              navPath={AppPaths.adminEventFeedback()}
            />
            {access.canManageDailyReports && (
              <NavigationListItem
                bold={true}
                title={'Daily Reports'}
                description={'Draft, edit, and export the daily report for JoCo Cruise Operations.'}
                navPath={AppPaths.adminDailyReports()}
              />
            )}
          </RowGroup>
        )}
        {access.canViewSettings && (
          <RowGroup title={'Configuration'}>
            <NavigationListItem
              bold={true}
              title={'Server Settings'}
              description={
                access.canEditSettings
                  ? 'Limits, notifications, Wi-Fi, and related server options.'
                  : 'View server settings. Only the admin account can change them.'
              }
              navPath={AppPaths.adminServerSettings()}
            />
            <NavigationListItem
              bold={true}
              title={'Disabled Features'}
              description={'Enable or disable features per client. Disabling for All Clients turns the API off.'}
              navPath={AppPaths.adminFeatures()}
            />
            {access.canManageClientApps && (
              <NavigationListItem
                bold={true}
                title={'Client Apps'}
                description={'Manage the list of suggested client apps.'}
                navPath={AppPaths.adminClientApps()}
              />
            )}
            {access.canAssignDiscordRegCodes && (
              <NavigationListItem
                bold={true}
                title={'Assign Reg Code'}
                description={'Allocate a pre-prod registration code to a Discord user. Does not work on boat.'}
                navPath={AppPaths.adminDiscordRegCode()}
              />
            )}
            {access.canManageAccessLevels && (
              <NavigationListItem
                bold={true}
                title={'Access Levels'}
                description={'Promote or demote Moderators, TwitarrTeam, and THO.'}
                navPath={AppPaths.adminAccessLevels()}
              />
            )}
            {access.canManageRoles && (
              <NavigationListItem
                bold={true}
                title={'User Roles'}
                description={'Assign roles such as Account Manager, Shutternaut, and Karaoke Manager.'}
                navPath={AppPaths.adminUserRoles()}
              />
            )}
            {access.canViewRollup && (
              <NavigationListItem
                bold={true}
                title={'Show Table Counts'}
                description={'Database row counts for users, posts, reports, and more.'}
                navPath={AppPaths.adminRollup()}
              />
            )}
            {access.canViewAuditLog && (
              <NavigationListItem
                bold={true}
                title={'Audit Log'}
                description={
                  'Settings changes, role and access level changes, auto-quarantines, and other server events.'
                }
                navPath={AppPaths.adminAuditLog()}
              />
            )}
          </RowGroup>
        )}
        {access.canManageSchedule && (
          <RowGroup title={'Data Loading'}>
            <NavigationListItem
              bold={true}
              title={'Schedule Manager'}
              description={'Update the schedule from Sched or an ICS file, and read the update log.'}
              navPath={AppPaths.adminSchedule()}
            />
            <NavigationListItem
              bold={true}
              title={'Locations'}
              description={'Venues suggested for LFGs and used to filter the schedule. Sync them with Sched.'}
              navPath={AppPaths.adminLocations()}
            />
            <NavigationListItem
              bold={true}
              title={'Performers'}
              description={'Import performers in bulk and link them to their events.'}
              navPath={AppPaths.adminPerformers()}
            />
            {access.canBulkUser && (
              <>
                <NavigationListItem
                  bold={true}
                  title={'User'}
                  description={'Download or upload a user archive. Server should be in admin-only mode for import.'}
                  navPath={AppPaths.adminBulkUser()}
                />
                <NavigationListItem
                  bold={true}
                  title={'Karaoke'}
                  description={'Reload karaoke songs from the server seed files.'}
                  navPath={AppPaths.adminKaraoke()}
                />
                <NavigationListItem
                  bold={true}
                  title={'Board Games'}
                  description={'Reload board games from the server seed files.'}
                  navPath={AppPaths.adminBoardgames()}
                />
                <NavigationListItem
                  bold={true}
                  title={'Time Zones'}
                  description={'Every time zone change we undergo during the cruise.'}
                  navPath={AppPaths.adminTimeZones()}
                />
              </>
            )}
          </RowGroup>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
