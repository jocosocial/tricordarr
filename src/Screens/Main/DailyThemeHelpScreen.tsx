import React from 'react';

import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {DailyThemeHelpTopicView} from '#src/Components/Views/Help/Common/DailyThemeHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';
import {useAdminAccess} from '#src/Hooks/Admin/useAdminAccess';

/**
 * Help for the Daily Themes list and a single theme. TwitarrTeam also sees the privileged actions for creating,
 * loading and editing themes.
 */
export const DailyThemeHelpScreen = () => {
  const access = useAdminAccess();
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'Daily Themes'}>
          <DailyThemeHelpTopicView showTitle={false} />
        </HelpChapterTitleView>
        {access.canManageThemes && (
          <>
            <HelpChapterTitleView title={'Privileged Actions'}>
              <HelpTopicView title={'New Theme'} icon={AppIcons.new}>
                Creates a theme for a cruise day.
              </HelpTopicView>
              <HelpTopicView title={'Load From Schedule'} icon={AppIcons.schedImport}>
                Previews and applies the "Theme:" events in the schedule as daily themes.
              </HelpTopicView>
              <HelpTopicView title={'Edit'} icon={AppIcons.edit}>
                Changes or deletes a theme.
              </HelpTopicView>
            </HelpChapterTitleView>
          </>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
