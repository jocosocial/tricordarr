import React from 'react';
import {Text} from 'react-native-paper';

import {DraftListItem} from '#src/Components/Lists/Items/DraftListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useComposerDrafts} from '#src/Hooks/Util/useComposerDrafts';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {ComposerDraft} from '#src/Libraries/Storage/ComposerDraftStorage';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';

/**
 * Lists the unsent forum posts and chat messages saved on this device for the current account. Tapping one
 * opens the thread or chat, whose composer restores the draft.
 */
export const DraftsSettingsScreen = () => {
  return (
    <LoggedInScreen>
      <DraftsSettingsScreenInner />
    </LoggedInScreen>
  );
};

/**
 * The list of unsent drafts, each of which opens back into its composer.
 */
const DraftsSettingsScreenInner = () => {
  const openPath = useOpenPath();
  const {drafts, isLoading} = useComposerDrafts();

  const openDraft = (draft: ComposerDraft) => {
    if (draft.target.kind === 'forum') {
      openPath(AppPaths.forumThread(draft.target.forumID));
    } else {
      openPath(AppPaths.fezChat(draft.target.fezID, draft.target.fezType));
    }
  };

  if (isLoading) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        {drafts.length === 0 ? (
          <PaddedContentView padTop={true}>
            <Text>
              No drafts. Text and photos you type into a forum thread or chat and leave unsent are saved here.
            </Text>
          </PaddedContentView>
        ) : (
          <ListSection>
            {drafts.map(draft => (
              <DraftListItem
                key={`${draft.target.kind}-${draft.target.kind === 'forum' ? draft.target.forumID : draft.target.fezID}`}
                draft={draft}
                onPress={() => openDraft(draft)}
              />
            ))}
          </ListSection>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
