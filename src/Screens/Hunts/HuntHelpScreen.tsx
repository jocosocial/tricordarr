import React from 'react';

import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpButtonHelpTopicView} from '#src/Components/Views/Help/Common/HelpButtonHelpTopicView';
import {ShareButtonHelpTopicView} from '#src/Components/Views/Help/Common/ShareButtonHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';
import {AppPaths} from '#src/Libraries/AppPaths';

/**
 * Help content for puzzle hunts: unlocks, answer matching, and submit.
 */
export const HuntHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            Puzzle hunts are collections of puzzles that unlock over the cruise. Open a hunt to see currently available
            puzzles.
          </HelpTopicView>
          <HelpTopicView title={'Unlocks'}>
            Puzzles may unlock at a scheduled time. Locked puzzles stay hidden until then. The hunt screen notes when
            the next one opens.
          </HelpTopicView>
          <HelpTopicView title={'Answers'}>
            Submissions are compared after ignoring case, spacing, and punctuation. A matching hint (not the full
            answer) shows a nudge instead of "Incorrect". Once you solve a puzzle you cannot submit more guesses, and
            the hunt list shows the canonical answer.
          </HelpTopicView>
          <HelpTopicView title={'Stickers'}>
            Some puzzles award a sticker when you solve them. It appears on the puzzle and next to it in the hunt.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <HelpTopicView icon={AppIcons.submit} title={'Submit'}>
            Enter an answer on an unsolved puzzle and press Submit. Duplicate guesses return your earlier result without
            adding a new row.
          </HelpTopicView>
          <HelpTopicView icon={AppIcons.hunts} title={'Hunt'}>
            Opens the parent hunt. Shown when a puzzle was opened directly, such as from a link. If you already came
            from that hunt, use Back instead.
          </HelpTopicView>
          <ShareButtonHelpTopicView />
          <HelpButtonHelpTopicView />
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Privileged Actions'}>
          <HelpTopicView title={'New Hunt'} icon={AppIcons.new}>
            Create a hunt from the hunt list. Only shown to Hunt Managers and TwitarrTeam.
          </HelpTopicView>
          <HelpTopicView title={'Edit'} icon={AppIcons.edit}>
            Edit or delete the hunt and edit its puzzles. Only shown to Hunt Managers and TwitarrTeam.
          </HelpTopicView>
          <NavigationListItem
            title={'Manage Puzzle Hunts'}
            description={'Create and edit puzzle hunts and their puzzles.'}
            icon={AppIcons.hunts}
            navPath={AppPaths.huntManageHelp()}
          />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
