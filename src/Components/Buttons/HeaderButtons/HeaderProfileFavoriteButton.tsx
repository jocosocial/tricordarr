import React from 'react';

import {HeaderFavoriteButton} from '#src/Components/Buttons/HeaderButtons/HeaderFavoriteButton';
import {useUserFavoriteMutation} from '#src/Queries/Users/UserFavoriteMutations';
import type {ProfilePublicData} from '#src/Structs/ControllerStructs';

interface HeaderProfileFavoriteButtonProps {
  profile: ProfilePublicData;
}

/**
 * Header button that toggles whether the viewer has favorited the profile's user. The mutation hook
 * updates the cache optimistically, so the star flips at once.
 */
export const HeaderProfileFavoriteButton = (props: HeaderProfileFavoriteButtonProps) => {
  const favoriteMutation = useUserFavoriteMutation();

  const handleFavorite = () => {
    favoriteMutation.mutate({
      header: props.profile.header,
      action: props.profile.isFavorite ? 'unfavorite' : 'favorite',
    });
  };

  return (
    <HeaderFavoriteButton
      isFavorite={props.profile.isFavorite}
      onPress={handleFavorite}
      disabled={favoriteMutation.isPending}
    />
  );
};
