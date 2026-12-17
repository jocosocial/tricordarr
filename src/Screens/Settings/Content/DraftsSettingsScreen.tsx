import React, {useMemo} from 'react';
import {Text} from 'react-native-paper';

import {DraftListItem} from '#src/Components/Lists/Items/DraftListItem';
import {OutboxListItem} from '#src/Components/Lists/Items/OutboxListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useOutbox} from '#src/Hooks/Outbox/useOutbox';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useComposerDrafts} from '#src/Hooks/Util/useComposerDrafts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {buildDraftsList} from '#src/Libraries/Outbox/DraftsList';
import type {ComposerDraft} from '#src/Libraries/Storage/ComposerDraftStorage';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';

/**
 * Everything on this device that the server does not have yet, for the current account: content waiting to
 * be sent, and drafts. A reply draft opens its thread or chat, whose composer restores it.
 */
export const DraftsSettingsScreen = () => {
  return (
    <LoggedInScreen>
      <DraftsSettingsScreenInner />
    </LoggedInScreen>
  );
};

/**
 * The list itself: what is waiting to be sent first, then the drafts.
 */
const DraftsSettingsScreenInner = () => {
  const openPath = useOpenPath();
  const {drafts: composerDrafts, isLoading} = useComposerDrafts();
  const {items, loaded} = useOutbox();
  const {waiting, drafts} = useMemo(() => buildDraftsList(composerDrafts, items), [composerDrafts, items]);

  const openDraft = (draft: ComposerDraft) => {
    if (draft.target.kind === 'forum') {
      openPath(AppPaths.forumThread(draft.target.forumID));
    } else {
      openPath(AppPaths.fezChat(draft.target.fezID, draft.target.fezType));
    }
  };

  if (isLoading || !loaded) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        {waiting.length === 0 && drafts.length === 0 && (
          <PaddedContentView padTop={true}>
            <Text>
              Nothing here. Text and photos you type into a forum thread or chat and leave unsent are saved here, and so
              is anything you queue or save as a draft while Twitarr cannot be reached.
            </Text>
          </PaddedContentView>
        )}
        {waiting.length > 0 && (
          <ListSection>
            <ListSubheader>Waiting to Send</ListSubheader>
            {waiting.map(item => (
              <OutboxListItem key={item.id} item={item} />
            ))}
          </ListSection>
        )}
        {drafts.length > 0 && (
          <ListSection>
            <ListSubheader>Drafts</ListSubheader>
            {drafts.map(entry =>
              entry.source === 'outbox' ? (
                <OutboxListItem key={entry.item.id} item={entry.item} />
              ) : (
                <DraftListItem
                  key={`${entry.draft.target.kind}-${entry.draft.target.kind === 'forum' ? entry.draft.target.forumID : entry.draft.target.fezID}`}
                  draft={entry.draft}
                  onPress={() => openDraft(entry.draft)}
                />
              ),
            )}
          </ListSection>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
