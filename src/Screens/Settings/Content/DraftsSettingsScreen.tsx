import React, {useMemo} from 'react';
import {Text} from 'react-native-paper';

import {SwitchRow} from '#src/Components/Forms/Fields/SwitchRow';
import {FormSection} from '#src/Components/Forms/FormSection';
import {DraftListItem} from '#src/Components/Lists/Items/DraftListItem';
import {OutboxListItem} from '#src/Components/Lists/Items/OutboxListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useOutbox, useOutboxSessionID, usePendingContentEnabled} from '#src/Hooks/Outbox/useOutbox';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useComposerDrafts} from '#src/Hooks/Util/useComposerDrafts';
import {alertDisablePendingContent} from '#src/Libraries/Alerts/OutboxAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {buildDraftsList} from '#src/Libraries/Outbox/DraftsList';
import {OutboxStore} from '#src/Libraries/Outbox/OutboxStore';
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
  const {drafts: composerDrafts, isLoading, removeDraft} = useComposerDrafts();
  const {items, loaded} = useOutbox();
  const {updateAppConfig} = useConfig();
  const pendingContentEnabled = usePendingContentEnabled();
  const sessionID = useOutboxSessionID();
  const {waiting, drafts} = useMemo(() => buildDraftsList(composerDrafts, items), [composerDrafts, items]);

  /**
   * Turns pending content on or off. Turning it off discards whatever is waiting to be sent (drafts are
   * kept), after asking when there is something to lose.
   */
  const onPendingContentChange = (value: boolean) => {
    if (value) {
      updateAppConfig({userPreferences: {enablePendingContent: true}});
      return;
    }
    const turnOff = () => {
      updateAppConfig({userPreferences: {enablePendingContent: false}});
      if (sessionID) {
        void OutboxStore.removePending(sessionID);
      }
    };
    if (waiting.length > 0) {
      alertDisablePendingContent(waiting.length, turnOff);
    } else {
      turnOff();
    }
  };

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
        <FormSection title={'Pending Content'}>
          <SwitchRow
            testID={'pendingContentEnabled-switch'}
            label={'Queue When Offline'}
            value={pendingContentEnabled}
            onValueChange={onPendingContentChange}
            helperText={
              'When Twitarr cannot be reached, offer to queue new content and send it automatically once the server is back, or to save it as a draft. Turn this off if queued content is misbehaving: saving will simply fail while offline. Turning it off discards anything waiting to be sent. Drafts are kept.'
            }
          />
        </FormSection>
        {waiting.length === 0 && drafts.length === 0 && (
          <PaddedContentView>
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
                  onDiscard={() => removeDraft(entry.draft)}
                />
              ),
            )}
          </ListSection>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
