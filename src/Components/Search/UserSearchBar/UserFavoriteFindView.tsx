import React from 'react';

import {UserFindSearchBar} from '#src/Components/Search/UserSearchBar/UserFindSearchBar';
import {ContentColumnView} from '#src/Components/Views/Content/ContentColumnView';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useUserFavoriteMutation} from '#src/Queries/Users/UserFavoriteMutations';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface UserFavoriteFindViewProps {
  favorites: UserHeader[];
}

/**
 * Adds a favorite by exact username, during pre-registration. The Directory and other users' profiles aren't available
 * then, so this is the only way to favorite someone.
 */
export const UserFavoriteFindView = ({favorites}: UserFavoriteFindViewProps) => {
  const {setSnackbarPayload} = useSnackbar();
  const favoriteMutation = useUserFavoriteMutation();

  const handlePress = (header: UserHeader) =>
    favoriteMutation.mutate(
      {action: 'favorite', header},
      {
        onSuccess: () => setSnackbarPayload({message: `Added ${header.username} to favorites`, messageType: 'success'}),
      },
    );

  return (
    <ContentColumnView>
      <UserFindSearchBar
        testID={'userFavoriteFind-input'}
        excludeHeaders={favorites}
        onPress={handlePress}
        clearOnPress={true}
        disabled={favoriteMutation.isPending}
      />
    </ContentColumnView>
  );
};
