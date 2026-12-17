import React from 'react';

import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

/**
 * The index of the help manual.
 */
export const HelpManualScreen = () => {
  const openPath = useOpenPath();
  const {appConfig} = useConfig();

  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'} noMargin={true}>
          <DataFieldListItem
            title={'General Help'}
            description={'Common buttons, content interactions, and general app features.'}
            icon={AppIcons.help}
            onPress={() => openPath(AppPaths.mainHelp())}
          />
          <DataFieldListItem
            title={'Cruise Help'}
            description={'Where to get assistance with the JoCo Cruise event and/or Twitarr.'}
            icon={AppIcons.faq}
            onPress={() => openPath(AppPaths.cruiseHelp())}
          />
          <DataFieldListItem
            title={'Report'}
            description={'Report content or users to the Twitarr Moderation Team.'}
            icon={AppIcons.report}
            onPress={() => openPath(AppPaths.reportHelp())}
          />
          <DataFieldListItem
            title={'Network Troubleshooting'}
            description={'Fixing on-board connectivity issues to the Twitarr server.'}
            icon={AppIcons.help}
            onPress={() => openPath(AppPaths.networkHelp())}
          />
          <DataFieldListItem
            title={'Accounts'}
            description={'Logging in to more than one account, switching between them, and signing out.'}
            icon={AppIcons.altAccount}
            onPress={() => openPath(AppPaths.accountsHelp())}
          />
          <DataFieldListItem
            title={'Notification Log'}
            description={
              'A record of every notification event this device received, even ones that did not produce a push notification.'
            }
            icon={AppIcons.logView}
            onPress={() => openPath(AppPaths.notificationLogHelp())}
          />
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Major Features'} noMargin={true}>
          <DataFieldListItem
            title={'Today'}
            description={'The main landing page of the app showing some useful information.'}
            icon={AppIcons.home}
            onPress={() => openPath(AppPaths.todayHelp())}
          />
          <DataFieldListItem
            title={'Forums'}
            description={'Forums, threads, posts, and how to participate in discussions.'}
            icon={AppIcons.forum}
            onPress={() => openPath(AppPaths.forumHelp())}
          />
          <DataFieldListItem
            title={'Seamail'}
            description={'Private messaging and group conversations.'}
            icon={AppIcons.seamail}
            onPress={() => openPath(AppPaths.seamailHelp())}
          />
          <DataFieldListItem
            title={'Looking For Group (LFG)'}
            description={'Self-organized activities with other cruisers.'}
            icon={AppIcons.lfg}
            onPress={() => openPath(AppPaths.lfgHelp())}
          />
          <DataFieldListItem
            title={'Schedule'}
            description={'Events, the schedule, day planner, and how to manage your cruise day.'}
            icon={AppIcons.events}
            onPress={() => openPath(AppPaths.scheduleHelp())}
          />
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Community'} noMargin={true}>
          <DataFieldListItem
            title={'User Profile'}
            description={'Your bio and what information is visible to others.'}
            icon={AppIcons.profile}
            onPress={() => openPath(AppPaths.userProfileHelp())}
          />
          <DataFieldListItem
            title={'User Directory'}
            description={'Directory of users on the cruise.'}
            icon={AppIcons.user}
            onPress={() => openPath(AppPaths.userDirectoryHelp())}
          />
          <DataFieldListItem
            title={'Performers'}
            description={'Official and Shadow performers.'}
            icon={AppIcons.performer}
            onPress={() => openPath(AppPaths.performerHelp())}
          />
          <DataFieldListItem
            title={'Quartermastarr'}
            description={'Find and offer items with other attendees.'}
            icon={AppIcons.quartermaster}
            onPress={() => openPath(AppPaths.quartermasterHelp())}
          />
          <DataFieldListItem
            title={'KrakenTalk'}
            description={'On-board WiFi calling with your friends.'}
            icon={AppIcons.krakentalk}
            onPress={() => openPath(AppPaths.krakenTalkHelp())}
          />
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Entertainment'} noMargin={true}>
          <DataFieldListItem
            title={'Photostream'}
            description={"It's a stream. Of photos. A photostream. Share what you're seeing on the ship."}
            icon={AppIcons.photostream}
            onPress={() => openPath(AppPaths.photostreamHelp())}
          />
          <DataFieldListItem
            title={'Microkaraoke'}
            description={'Record yourself singing a line of a song, then see a video of everyones contributions.'}
            icon={AppIcons.microKaraoke}
            onPress={() => openPath(AppPaths.microKaraokeHelp())}
          />
          <DataFieldListItem
            title={'Board Games'}
            description={'Find and play board games with other attendees.'}
            icon={AppIcons.games}
            onPress={() => openPath(AppPaths.boardgameHelp())}
          />
          <DataFieldListItem
            title={'Karaoke'}
            description={'Sing your heart out with other attendees.'}
            icon={AppIcons.karaoke}
            onPress={() => openPath(AppPaths.karaokeHelp())}
          />
          <DataFieldListItem
            title={'Daily Themes'}
            description={'Daily themes and what to expect for the day.'}
            icon={AppIcons.dailyTheme}
            onPress={() => openPath(AppPaths.dailyThemeHelp())}
          />
          <DataFieldListItem
            title={'Puzzle Hunts'}
            description={'Challenge your brain with puzzle hunts.'}
            icon={AppIcons.hunts}
            onPress={() => openPath(AppPaths.huntHelp())}
          />
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Documentation'} noMargin={true}>
          <DataFieldListItem
            title={'Deck Map'}
            description={'The deck map shows a visual representation of each deck on the ship.'}
            icon={AppIcons.map}
            onPress={() => openPath(AppPaths.mapHelp())}
          />
          {appConfig.enableExperiments && (
            <DataFieldListItem
              title={'Dining Menus'}
              description={'Holland America menus for the ship\u2019s restaurants and venues.'}
              icon={AppIcons.dining}
              onPress={() => openPath(AppPaths.diningHelp())}
            />
          )}
          <DataFieldListItem
            title={'Time Zones'}
            description={'Time zone settings and how to manage time changes.'}
            icon={AppIcons.time}
            onPress={() => openPath(AppPaths.timeZoneHelp())}
          />
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Special Roles'} noMargin={true}>
          <DataFieldListItem
            title={'Shutternauts'}
            description={'App-specific guidance for shutternauts.'}
            icon={AppIcons.shutternaut}
            onPress={() => openPath(AppPaths.shutternautHelp())}
          />
          <DataFieldListItem
            title={'Moderators'}
            description={'App-specific guidance for moderators.'}
            icon={AppIcons.moderator}
            onPress={() => openPath(AppPaths.moderatorHelp())}
          />
          <DataFieldListItem
            title={'Community Support'}
            description={'Reports, discussion, and the shared mailbox for the Community Support team.'}
            icon={AppIcons.communitySupport}
            onPress={() => openPath(AppPaths.communitySupportHelp())}
          />
          <DataFieldListItem
            title={'Server Admin'}
            description={'TwitarrTeam, THO, and admin tools in the app.'}
            icon={AppIcons.admin}
            onPress={() => openPath(AppPaths.adminHelp())}
          />
          <DataFieldListItem
            title={'Announcements'}
            description={'Create, edit, and delete system-wide announcements.'}
            icon={AppIcons.announcement}
            onPress={() => openPath(AppPaths.announcementHelp())}
          />
          <DataFieldListItem
            title={'Event Feedback'}
            description={'View and submit reports after hosting a shadow event or workshop.'}
            icon={AppIcons.feedback}
            onPress={() => openPath(AppPaths.eventFeedbackHelp())}
          />
          <DataFieldListItem
            title={'Daily Reports'}
            description={'Draft, edit, and export the daily report for JoCo Cruise Operations.'}
            icon={AppIcons.communitySupportReport}
            onPress={() => openPath(AppPaths.adminDailyReportsHelp())}
          />
          <DataFieldListItem
            title={'Schedule Manager'}
            description={'Update the schedule from Sched or an ICS file, and read the update log.'}
            icon={AppIcons.schedImport}
            onPress={() => openPath(AppPaths.adminScheduleHelp())}
          />
          <DataFieldListItem
            title={'Audit Log'}
            description={'Settings, role, and access level changes, and other server events.'}
            icon={AppIcons.logView}
            onPress={() => openPath(AppPaths.adminAuditLogHelp())}
          />
          <DataFieldListItem
            title={'Registration Codes'}
            description={'Look up codes, unlock password recovery, and allocate Discord codes.'}
            icon={AppIcons.registrationCode}
            onPress={() => openPath(AppPaths.registrationCodeHelp())}
          />
          <DataFieldListItem
            title={'Manage Puzzle Hunts'}
            description={'Create and edit puzzle hunts and their puzzles.'}
            icon={AppIcons.hunts}
            onPress={() => openPath(AppPaths.huntManageHelp())}
          />
          <DataFieldListItem
            title={'Client Apps'}
            description={'The suggested client apps shown on the website and printed posters.'}
            icon={AppIcons.webview}
            onPress={() => openPath(AppPaths.adminClientAppsHelp())}
          />
          <DataFieldListItem
            title={'Server Settings'}
            description={'Limits, notifications, Wi-Fi, and related server options.'}
            icon={AppIcons.settings}
            onPress={() => openPath(AppPaths.adminServerSettingsHelp())}
          />
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Advanced'} noMargin={true}>
          <DataFieldListItem
            title={'Webview'}
            description={'Integrated webview and how to use Twitarr features not yet in the app.'}
            icon={AppIcons.webview}
            onPress={() => openPath(AppPaths.siteUIHelp())}
          />
          <DataFieldListItem
            title={'Pre-Registration'}
            description={'Features that are available before the cruise starts.'}
            icon={AppIcons.preregistration}
            onPress={() => openPath(AppPaths.preRegistrationHelp())}
          />
          <DataFieldListItem
            title={'Disabled Features'}
            description={'Features that are administratively disabled in the app.'}
            icon={AppIcons.disabled}
            onPress={() => openPath(AppPaths.disabledHelp())}
          />
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'About'} noMargin={true}>
          <DataFieldListItem
            title={'About Tricordarr'}
            description={'This particular client app.'}
            icon={AppIcons.tricordarr}
            onPress={() => openPath(AppPaths.aboutTricordarr())}
          />
          <DataFieldListItem
            title={'About Twitarr'}
            description={'The Twitarr service and its history with JoCo Cruise.'}
            icon={AppIcons.twitarr}
            onPress={() => openPath(AppPaths.aboutTwitarr())}
          />
          <DataFieldListItem
            title={'Privacy Policy'}
            description={'View the service and app privacy policies.'}
            icon={AppIcons.privacy}
            onPress={() => openPath(AppPaths.privacy())}
          />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
