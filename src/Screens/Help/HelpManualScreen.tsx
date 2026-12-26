import React from 'react';

import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {ListPaneTitlesContext} from '#src/Context/Contexts/ListPaneTitlesContext';
import {AppIcons} from '#src/Enums/Icons';
import {AppPaths} from '#src/Libraries/AppPaths';

/**
 * The index of the help manual. On a tablet with room for two panes it is the list, the topic picked opens beside it,
 * and the rows show only their titles. A topic opened from anywhere else still opens in place, in the user's own tab.
 */
export const HelpManualScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <ListPaneTitlesContext.Provider value={true}>
          <HelpChapterTitleView title={'General'}>
            <NavigationListItem
              title={'General Help'}
              description={'Common buttons, content interactions, and general app features.'}
              icon={AppIcons.help}
              navPath={AppPaths.mainHelp()}
            />
            <NavigationListItem
              title={'Cruise Help'}
              description={'Where to get assistance with the JoCo Cruise event and/or Twitarr.'}
              icon={AppIcons.faq}
              navPath={AppPaths.cruiseHelp()}
            />
            <NavigationListItem
              title={'Report'}
              description={'Report content or users to the Twitarr Moderation Team.'}
              icon={AppIcons.report}
              navPath={AppPaths.reportHelp()}
            />
            <NavigationListItem
              title={'Network Troubleshooting'}
              description={'Fixing on-board connectivity issues to the Twitarr server.'}
              icon={AppIcons.help}
              navPath={AppPaths.networkHelp()}
            />
            <NavigationListItem
              title={'Accounts'}
              description={'Logging in to more than one account, switching between them, and signing out.'}
              icon={AppIcons.altAccount}
              navPath={AppPaths.accountsHelp()}
            />
            <NavigationListItem
              title={'Notification Log'}
              description={
                'A record of every notification event this device received, even ones that did not produce a push notification.'
              }
              icon={AppIcons.logView}
              navPath={AppPaths.notificationLogHelp()}
            />
          </HelpChapterTitleView>
          <HelpChapterTitleView title={'Major Features'}>
            <NavigationListItem
              title={'Today'}
              description={'The main landing page of the app showing some useful information.'}
              icon={AppIcons.home}
              navPath={AppPaths.todayHelp()}
            />
            <NavigationListItem
              title={'Forums'}
              description={'Forums, threads, posts, and how to participate in discussions.'}
              icon={AppIcons.forum}
              navPath={AppPaths.forumHelp()}
            />
            <NavigationListItem
              title={'Seamail'}
              description={'Private messaging and group conversations.'}
              icon={AppIcons.seamail}
              navPath={AppPaths.seamailHelp()}
            />
            <NavigationListItem
              title={'Looking For Group (LFG)'}
              description={'Self-organized activities with other cruisers.'}
              icon={AppIcons.lfg}
              navPath={AppPaths.lfgHelp()}
            />
            <NavigationListItem
              title={'Schedule'}
              description={'Events, the schedule, day planner, and how to manage your cruise day.'}
              icon={AppIcons.events}
              navPath={AppPaths.scheduleHelp()}
            />
          </HelpChapterTitleView>
          <HelpChapterTitleView title={'Community'}>
            <NavigationListItem
              title={'User Profile'}
              description={'Your bio and what information is visible to others.'}
              icon={AppIcons.profile}
              navPath={AppPaths.userProfileHelp()}
            />
            <NavigationListItem
              title={'User Directory'}
              description={'Directory of users on the cruise.'}
              icon={AppIcons.user}
              navPath={AppPaths.userDirectoryHelp()}
            />
            <NavigationListItem
              title={'Performers'}
              description={'Official and Shadow performers.'}
              icon={AppIcons.performer}
              navPath={AppPaths.performerHelp()}
            />
            <NavigationListItem
              title={'Quartermastarr'}
              description={'Find and offer items with other attendees.'}
              icon={AppIcons.quartermaster}
              navPath={AppPaths.quartermasterHelp()}
            />
            <NavigationListItem
              title={'KrakenTalk'}
              description={'On-board WiFi calling with your friends.'}
              icon={AppIcons.krakentalk}
              navPath={AppPaths.krakenTalkHelp()}
            />
          </HelpChapterTitleView>
          <HelpChapterTitleView title={'Entertainment'}>
            <NavigationListItem
              title={'Photostream'}
              description={"It's a stream. Of photos. A photostream. Share what you're seeing on the ship."}
              icon={AppIcons.photostream}
              navPath={AppPaths.photostreamHelp()}
            />
            <NavigationListItem
              title={'Microkaraoke'}
              description={'Record yourself singing a line of a song, then see a video of everyones contributions.'}
              icon={AppIcons.microKaraoke}
              navPath={AppPaths.microKaraokeHelp()}
            />
            <NavigationListItem
              title={'Board Games'}
              description={'Find and play board games with other attendees.'}
              icon={AppIcons.games}
              navPath={AppPaths.boardgameHelp()}
            />
            <NavigationListItem
              title={'Karaoke'}
              description={'Sing your heart out with other attendees.'}
              icon={AppIcons.karaoke}
              navPath={AppPaths.karaokeHelp()}
            />
            <NavigationListItem
              title={'Daily Themes'}
              description={'Daily themes and what to expect for the day.'}
              icon={AppIcons.dailyTheme}
              navPath={AppPaths.dailyThemeHelp()}
            />
            <NavigationListItem
              title={'Puzzle Hunts'}
              description={'Challenge your brain with puzzle hunts.'}
              icon={AppIcons.hunts}
              navPath={AppPaths.huntHelp()}
            />
          </HelpChapterTitleView>
          <HelpChapterTitleView title={'Documentation'}>
            <NavigationListItem
              title={'Deck Map'}
              description={'The deck map shows a visual representation of each deck on the ship.'}
              icon={AppIcons.map}
              navPath={AppPaths.mapHelp()}
            />
            <NavigationListItem
              title={'Time Zones'}
              description={'Time zone settings and how to manage time changes.'}
              icon={AppIcons.time}
              navPath={AppPaths.timeZoneHelp()}
            />
          </HelpChapterTitleView>
          <HelpChapterTitleView title={'Special Roles'}>
            <NavigationListItem
              title={'Shutternauts'}
              description={'App-specific guidance for shutternauts.'}
              icon={AppIcons.shutternaut}
              navPath={AppPaths.shutternautHelp()}
            />
            <NavigationListItem
              title={'Moderators'}
              description={'App-specific guidance for moderators.'}
              icon={AppIcons.moderator}
              navPath={AppPaths.moderatorHelp()}
            />
            <NavigationListItem
              title={'Community Support'}
              description={'Reports, discussion, and the shared mailbox for the Community Support team.'}
              icon={AppIcons.communitySupport}
              navPath={AppPaths.communitySupportHelp()}
            />
            <NavigationListItem
              title={'Server Admin'}
              description={'TwitarrTeam, THO, and admin tools in the app.'}
              icon={AppIcons.admin}
              navPath={AppPaths.adminHelp()}
            />
            <NavigationListItem
              title={'Announcements'}
              description={'Create, edit, and delete system-wide announcements.'}
              icon={AppIcons.announcement}
              navPath={AppPaths.announcementHelp()}
            />
            <NavigationListItem
              title={'Event Feedback'}
              description={'View and submit reports after hosting a shadow event or workshop.'}
              icon={AppIcons.feedback}
              navPath={AppPaths.eventFeedbackHelp()}
            />
            <NavigationListItem
              title={'Daily Reports'}
              description={'Draft, edit, and export the daily report for JoCo Cruise Operations.'}
              icon={AppIcons.communitySupportReport}
              navPath={AppPaths.adminDailyReportsHelp()}
            />
            <NavigationListItem
              title={'Schedule Manager'}
              description={'Update the schedule from Sched or an ICS file, and read the update log.'}
              icon={AppIcons.schedImport}
              navPath={AppPaths.adminScheduleHelp()}
            />
            <NavigationListItem
              title={'Audit Log'}
              description={'Settings, role, and access level changes, and other server events.'}
              icon={AppIcons.logView}
              navPath={AppPaths.adminAuditLogHelp()}
            />
            <NavigationListItem
              title={'Registration Codes'}
              description={'Look up codes, unlock password recovery, and allocate Discord codes.'}
              icon={AppIcons.registrationCode}
              navPath={AppPaths.registrationCodeHelp()}
            />
            <NavigationListItem
              title={'Manage Puzzle Hunts'}
              description={'Create and edit puzzle hunts and their puzzles.'}
              icon={AppIcons.hunts}
              navPath={AppPaths.huntManageHelp()}
            />
            <NavigationListItem
              title={'Client Apps'}
              description={'The suggested client apps shown on the website and printed posters.'}
              icon={AppIcons.webview}
              navPath={AppPaths.adminClientAppsHelp()}
            />
            <NavigationListItem
              title={'Server Settings'}
              description={'Limits, notifications, Wi-Fi, and related server options.'}
              icon={AppIcons.settings}
              navPath={AppPaths.adminServerSettingsHelp()}
            />
          </HelpChapterTitleView>
          <HelpChapterTitleView title={'Advanced'}>
            <NavigationListItem
              title={'Webview'}
              description={'Integrated webview and how to use Twitarr features not yet in the app.'}
              icon={AppIcons.webview}
              navPath={AppPaths.siteUIHelp()}
            />
            <NavigationListItem
              title={'Pre-Registration'}
              description={'Features that are available before the cruise starts.'}
              icon={AppIcons.preregistration}
              navPath={AppPaths.preRegistrationHelp()}
            />
            <NavigationListItem
              title={'Disabled Features'}
              description={'Features that are administratively disabled in the app.'}
              icon={AppIcons.disabled}
              navPath={AppPaths.disabledHelp()}
            />
          </HelpChapterTitleView>
          <HelpChapterTitleView title={'About'}>
            <NavigationListItem
              title={'About Tricordarr'}
              description={'This particular client app.'}
              icon={AppIcons.tricordarr}
              navPath={AppPaths.aboutTricordarr()}
            />
            <NavigationListItem
              title={'About Twitarr'}
              description={'The Twitarr service and its history with JoCo Cruise.'}
              icon={AppIcons.twitarr}
              navPath={AppPaths.aboutTwitarr()}
            />
            <NavigationListItem
              title={'Privacy Policy'}
              description={'View the service and app privacy policies.'}
              icon={AppIcons.privacy}
              navPath={AppPaths.privacy()}
            />
          </HelpChapterTitleView>
        </ListPaneTitlesContext.Provider>
      </ScrollingContentView>
    </AppView>
  );
};
