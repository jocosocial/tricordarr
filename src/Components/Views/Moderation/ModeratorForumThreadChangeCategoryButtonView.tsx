import {useQueryClient} from '@tanstack/react-query';
import React from 'react';
import {Menu} from 'react-native-paper';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppMenu} from '#src/Components/Menus/AppMenu';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {invalidateQueryKeys} from '#src/Libraries/QueryInvalidation';
import {useForumCategoriesQuery} from '#src/Queries/Forum/ForumCategoryQueries';
import {getForumModerationCacheKeys, getModerationLogCacheKeys} from '#src/Queries/Moderation/ModerationCacheKeys';
import {useForumSetCategoryMutation} from '#src/Queries/Moderation/ModerationMutations';

interface ModeratorForumThreadChangeCategoryButtonViewProps {
  forumID: string;
  currentCategoryID: string;
  isDeleted: boolean;
}

/**
 * Change-category menu for a forum thread on the moderate screen.
 */
export const ModeratorForumThreadChangeCategoryButtonView = ({
  forumID,
  currentCategoryID,
  isDeleted,
}: ModeratorForumThreadChangeCategoryButtonViewProps) => {
  const queryClient = useQueryClient();
  const {setSnackbarPayload} = useSnackbar();
  const {theme} = useAppTheme();
  const {visible, openMenu, closeMenu} = useMenu();
  const {data: categories} = useForumCategoriesQuery();
  const setCategoryMutation = useForumSetCategoryMutation();

  const onSetCategory = (categoryID: string) => {
    closeMenu();
    setCategoryMutation.mutate(
      {forumID, categoryID, fromCategoryID: currentCategoryID},
      {
        onSuccess: async () => {
          // Rule 7.1: the thread's moderation view and the action log are server-generated. The category
          // lists were already updated by the mutation (moveThread).
          await invalidateQueryKeys(
            queryClient,
            getForumModerationCacheKeys(forumID).concat(getModerationLogCacheKeys()),
          );
          setSnackbarPayload({message: 'Forum category updated.', messageType: 'info'});
        },
      },
    );
  };

  return (
    <PaddedContentView>
      <AppMenu
        visible={visible}
        onDismiss={closeMenu}
        anchor={
          <PrimaryActionButton
            testID={'forumModerateChangeCategory-button'}
            buttonText={'Change Category'}
            buttonColor={theme.colors.twitarrNeutralButton}
            disabled={isDeleted || setCategoryMutation.isPending}
            isLoading={setCategoryMutation.isPending}
            onPress={openMenu}
          />
        }>
        {(categories ?? []).map(category => (
          <Menu.Item
            key={category.categoryID}
            dense={false}
            title={category.title}
            disabled={category.categoryID === currentCategoryID}
            onPress={() => onSetCategory(category.categoryID)}
          />
        ))}
      </AppMenu>
    </PaddedContentView>
  );
};
