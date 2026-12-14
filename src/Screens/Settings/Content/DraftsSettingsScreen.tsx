import React from 'react';
import {Text} from 'react-native-paper';

import {DraftListItem} from '#src/Components/Lists/Items/DraftListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {useComposerDrafts} from '#src/Hooks/Util/useComposerDrafts';
import type {ComposerDraft} from '#src/Libraries/Storage/ComposerDraftStorage';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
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

const DraftsSettingsScreenInner = () => {
  const navigation = useCommonStack();
  const {drafts, isLoading} = useComposerDrafts();

  const openDraft = (draft: ComposerDraft) => {
    if (draft.target.kind === 'forum') {
      navigation.push(CommonStackComponents.forumThreadScreen, {forumID: draft.target.forumID});
    } else {
      navigation.push(FezTypeHelpers.getChatScreen(draft.target.fezType), {fezID: draft.target.fezID});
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
