import React, {useMemo} from 'react';
import {View} from 'react-native';
import {Menu} from 'react-native-paper';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {AppMenu} from '#src/Components/Menus/AppMenu';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {useModeration} from '#src/Context/Contexts/ModerationContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {ContentModerationStatusHelpers} from '#src/Helpers/Enums/ContentModerationStatusHelpers';
import {useFezCacheReducer} from '#src/Hooks/Fez/useFezCacheReducer';
import {useForumCacheReducer} from '#src/Hooks/Forum/useForumCacheReducer';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useModerationContentActions} from '#src/Hooks/Moderation/useModerationContentActions';
import type {ModeratedContentData} from '#src/Libraries/Moderation/ModerationStateContext';

interface ModeratorStateViewProps {
  data: ModeratedContentData;
}

/**
 * Current moderation status and Set State menu for a piece of content.
 */
export const ModeratorStateView = ({data}: ModeratorStateViewProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const {theme} = useAppTheme();
  const {fromData} = useModeration();
  const context = useMemo(() => fromData(data), [data, fromData]);
  const actions = useModerationContentActions(context.cacheKeys);
  const {updateThreadVisibility} = useForumCacheReducer();
  const {updateFezVisibility} = useFezCacheReducer();

  return (
    <View>
      <DataFieldListItem
        title={'Current State'}
        description={ContentModerationStatusHelpers.getLabel(data.moderationStatus)}
      />
      <PaddedContentView>
        <AppMenu
          visible={visible}
          onDismiss={closeMenu}
          anchor={
            <PrimaryActionButton
              testID={'moderationSetState-button'}
              buttonText={'Set State'}
              buttonColor={theme.colors.twitarrNeutralButton}
              disabled={context.isDeleted || actions.isLoading}
              isLoading={actions.isLoading}
              onPress={openMenu}
            />
          }>
          {ContentModerationStatusHelpers.settableStates.map(state => (
            <Menu.Item
              key={state}
              dense={false}
              title={ContentModerationStatusHelpers.getActionLabel(state)}
              disabled={state === data.moderationStatus}
              onPress={() => {
                closeMenu();
                actions.setState(context.path, context.contentID, state, () => {
                  if ('forumID' in data && !('forumPost' in data)) {
                    updateThreadVisibility(data.forumID, data.categoryID, state, data.title);
                  }
                  if ('fez' in data) {
                    updateFezVisibility(
                      data.fez.fezID,
                      data.fez.fezType,
                      state,
                      data.fez.title,
                      data.fez.info,
                      data.fez.location,
                    );
                  }
                });
              }}
            />
          ))}
        </AppMenu>
      </PaddedContentView>
    </View>
  );
};
