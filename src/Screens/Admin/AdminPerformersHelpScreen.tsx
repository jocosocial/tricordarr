import React from 'react';

import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';

/**
 * Help for the performer admin screens: what a bulk import and a link spreadsheet do, and the choices
 * that change or delete data.
 */
export const AdminPerformersHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            Performers are managed in two steps. A bulk import creates and updates official performers. A link
            spreadsheet then attaches them to their events. Both stage a file on the server first, so you can review the
            result before anything changes.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Add or Edit One Performer'}>
          <HelpTopicView title={'Adding'}>
            Adds an official performer. If a performer already has the same name, their whole profile is replaced. A
            Shadow Cruise organizer has to create their own profile.
          </HelpTopicView>
          <HelpTopicView title={'Alternative Names'}>
            Other names a spreadsheet may use for the performer. Imports match on these as well as on the name.
          </HelpTopicView>
          <HelpTopicView title={'Deleting'}>
            Removes the profile and all of its event links. It can't be undone.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Bulk Import'}>
          <HelpTopicView title={'Sources'}>
            Fetch from Sched has the server pull the speakers itself. The two upload options take a file: a Sched
            speaker export or a list of performers. Each one replaces whatever import is already staged.
          </HelpTopicView>
          <HelpTopicView title={'Merge and Overwrite'}>
            Merge keeps an existing value when the import leaves it blank and adds the import's years to the years
            already recorded. Overwrite replaces every profile field and the years with the import, blanks included.
            Photos of existing performers are never changed by either.
          </HelpTopicView>
          <HelpTopicView title={'Process Deletes'}>
            Deletes every official performer that is not in the import, along with their event links. Only use it with a
            complete import.
          </HelpTopicView>
          <HelpTopicView title={'Update Existing and Link Events'}>
            Turn these off to only create new performers, or to leave event links alone.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Link Spreadsheet'}>
          <HelpTopicView title={'Applying Links'}>
            Replaces every performer-event link that was not added by hand with the ones in the spreadsheet. Links added
            by hand from an event are kept.
          </HelpTopicView>
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
