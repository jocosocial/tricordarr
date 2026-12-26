import {useNavigation} from '@react-navigation/native';
import React, {useCallback, useEffect, useMemo} from 'react';
import {View} from 'react-native';
import {Text} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {FormView} from '#src/Components/Forms/FormView';
import {DraftListItem} from '#src/Components/Lists/Items/DraftListItem';
import {OutboxListItem} from '#src/Components/Lists/Items/OutboxListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {AppIcons} from '#src/Enums/Icons';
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
 * The list itself: what is waiting to be sent first, then the drafts. The header links to the Query Client
 * settings, where queueing can be switched off.
 */
const DraftsSettingsScreenInner = () => {
  const openPath = useOpenPath();
  const {drafts: composerDrafts, isLoading, removeDraft} = useComposerDrafts();
  const {items, loaded} = useOutbox();
  const navigation = useNavigation();
  const {waiting, drafts} = useMemo(() => buildDraftsList(composerDrafts, items), [composerDrafts, items]);

  const openDraft = (draft: ComposerDraft) => {
    if (draft.target.kind === 'forum') {
      openPath(AppPaths.forumThread(draft.target.forumID));
    } else {
      openPath(AppPaths.fezChat(draft.target.fezID, draft.target.fezType));
    }
  };

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item
            title={'Query Client Settings'}
            iconName={AppIcons.settings}
            onPress={() => openPath(AppPaths.querySettings())}
          />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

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
        <RowGroup title={'Waiting to Send'}>
          {waiting.length === 0 && (
            <FormView>
              <Text>Nothing is waiting to be sent.</Text>
            </FormView>
          )}
          {waiting.map(item => (
            <OutboxListItem key={item.id} item={item} />
          ))}
        </RowGroup>
        <RowGroup title={'Drafts'}>
          {drafts.length === 0 && (
            <FormView>
              <Text>No drafts.</Text>
            </FormView>
          )}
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
        </RowGroup>
      </ScrollingContentView>
    </AppView>
  );
};
