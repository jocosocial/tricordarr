import React from 'react';
import {Menu} from 'react-native-paper';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppMenu} from '#src/Components/Menus/AppMenu';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useForumCategoriesQuery} from '#src/Queries/Forum/ForumCategoryQueries';
import {getForumModerationCacheKeys} from '#src/Queries/Moderation/ModerationCacheKeys';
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
  const {setSnackbarPayload} = useSnackbar();
  const {theme} = useAppTheme();
  const {visible, openMenu, closeMenu} = useMenu();
  const {data: categories} = useForumCategoriesQuery();
  const setCategoryMutation = useForumSetCategoryMutation();

  const onSetCategory = (categoryID: string) => {
    closeMenu();
    setCategoryMutation.mutate(
      // The mutation moves the thread between the cached category lists and refetches its moderation view.
      {forumID, categoryID, fromCategoryID: currentCategoryID, moderationKeys: getForumModerationCacheKeys(forumID)},
      {
        onSuccess: () => {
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
