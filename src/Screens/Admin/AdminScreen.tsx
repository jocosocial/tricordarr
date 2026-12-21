import React, {useEffect} from 'react';
import {Divider} from 'react-native-paper';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {PrivilegedUserAccounts} from '#src/Enums/UserAccessLevel';
import {useAdminAccess} from '#src/Hooks/Admin/useAdminAccess';
import {useOpenDestination} from '#src/Hooks/UI/useOpenDestination';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';

export const AdminScreen = () => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminScreenInner />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

/**
 * Server Admin hub, grouped to match Swiftarr's `/admin` root: Communication, Configuration, and Data Loading.
 */
const AdminScreenInner = () => {
  const openPath = useOpenPath();
  const openDestination = useOpenDestination();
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
          <>
            <Divider bold={true} />
            <ListSection>
              <ListSubheader>Communication</ListSubheader>
              <NavigationListItem
                title={'Announcements'}
                description={'Create, edit, and delete system-wide announcements.'}
                navPath={AppPaths.adminAnnouncements()}
              />
              <NavigationListItem
                title={'Daily Themes'}
                description={'Set info for theme days, including explanatory text and pictures.'}
                onPress={() => openDestination('dailyThemes')}
              />
              <NavigationListItem
                title={'TwitarrTeam Seamail'}
                description={
                  ttSeamailCount ? `Seamail to @twitarrteam. ${ttSeamailCount} new.` : 'Seamail to @twitarrteam.'
                }
                navPath={AppPaths.seamailList({asPrivilegedUser: PrivilegedUserAccounts.TwitarrTeam, noDrawer: true})}
              />
              <NavigationListItem
                title={'TwitarrTeam Forum Mentions'}
                description={
                  ttMentionCount
                    ? `Mentions of @twitarrteam in forum posts. ${ttMentionCount} new.`
                    : 'Mentions of @twitarrteam in forum posts.'
                }
                onPress={() =>
                  openPath(AppPaths.forumPostMentions({asPrivilegedUser: PrivilegedUserAccounts.TwitarrTeam}))
                }
              />
              <NavigationListItem
                title={'Event Feedback'}
                description={'Print room signs, view host reports, and download CSV.'}
                navPath={AppPaths.adminEventFeedback()}
              />
              {access.canManageDailyReports && (
                <NavigationListItem
                  title={'Daily Reports'}
                  description={'Draft, edit, and export the daily report for JoCo Cruise Operations.'}
                  navPath={AppPaths.adminDailyReports()}
                />
              )}
            </ListSection>
          </>
        )}
        {access.canViewSettings && (
          <>
            <Divider bold={true} />
            <ListSection>
              <ListSubheader>Configuration</ListSubheader>
              <NavigationListItem
                title={'Server Settings'}
                description={
                  access.canEditSettings
                    ? 'Limits, notifications, Wi-Fi, and related server options.'
                    : 'View server settings. Only the admin account can change them.'
                }
                navPath={AppPaths.adminServerSettings()}
              />
              <NavigationListItem
                title={'Disabled Features'}
                description={'Enable or disable features per client. Disabling for All Clients turns the API off.'}
                navPath={AppPaths.adminFeatures()}
              />
              {access.canManageClientApps && (
                <NavigationListItem
                  title={'Client Apps'}
                  description={'Manage the list of suggested client apps.'}
                  navPath={AppPaths.adminClientApps()}
                />
              )}
              {access.canAssignDiscordRegCodes && (
                <NavigationListItem
                  title={'Assign Reg Code'}
                  description={'Allocate a pre-prod registration code to a Discord user. Does not work on boat.'}
                  navPath={AppPaths.adminDiscordRegCode()}
                />
              )}
              {access.canManageAccessLevels && (
                <NavigationListItem
                  title={'Access Levels'}
                  description={'Promote or demote Moderators, TwitarrTeam, and THO.'}
                  navPath={AppPaths.adminAccessLevels()}
                />
              )}
              {access.canManageRoles && (
                <NavigationListItem
                  title={'User Roles'}
                  description={'Assign roles such as Account Manager, Shutternaut, and Karaoke Manager.'}
                  navPath={AppPaths.adminUserRoles()}
                />
              )}
              {access.canViewRollup && (
                <NavigationListItem
                  title={'Show Table Counts'}
                  description={'Database row counts for users, posts, reports, and more.'}
                  navPath={AppPaths.adminRollup()}
                />
              )}
              {access.canViewAuditLog && (
                <NavigationListItem
                  title={'Audit Log'}
                  description={
                    'Settings changes, role and access level changes, auto-quarantines, and other server events.'
                  }
                  navPath={AppPaths.adminAuditLog()}
                />
              )}
            </ListSection>
          </>
        )}
        {access.canManageSchedule && (
          <>
            <Divider bold={true} />
            <ListSection>
              <ListSubheader>Data Loading</ListSubheader>
              <NavigationListItem
                title={'Schedule Manager'}
                description={'Update the schedule from Sched or an ICS file, and read the update log.'}
                navPath={AppPaths.adminSchedule()}
              />
              <NavigationListItem
                title={'Locations'}
                description={'Venues suggested for LFGs and used to filter the schedule. Sync them with Sched.'}
                navPath={AppPaths.adminLocations()}
              />
              <NavigationListItem
                title={'Performers'}
                description={'Import performers in bulk and link them to their events.'}
                navPath={AppPaths.adminPerformers()}
              />
              {access.canBulkUser && (
                <>
                  <NavigationListItem
                    title={'User'}
                    description={'Download or upload a user archive. Server should be in admin-only mode for import.'}
                    navPath={AppPaths.adminBulkUser()}
                  />
                  <NavigationListItem
                    title={'Karaoke'}
                    description={'Reload karaoke songs from the server seed files.'}
                    navPath={AppPaths.adminKaraoke()}
                  />
                  <NavigationListItem
                    title={'Board Games'}
                    description={'Reload board games from the server seed files.'}
                    navPath={AppPaths.adminBoardgames()}
                  />
                  <NavigationListItem
                    title={'Time Zones'}
                    description={'Every time zone change we undergo during the cruise.'}
                    navPath={AppPaths.adminTimeZones()}
                  />
                </>
              )}
            </ListSection>
          </>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
