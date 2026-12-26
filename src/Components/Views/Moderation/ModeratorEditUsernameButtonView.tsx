import React from 'react';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {GroupContentRow} from '#src/Components/Lists/RowGroup';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

interface ModeratorEditUsernameButtonViewProps {
  userID: string;
  username?: string;
  disabled?: boolean;
}

/**
 * Navigates to the moderator change-username form from a profile moderate screen.
 */
export const ModeratorEditUsernameButtonView = ({userID, username, disabled}: ModeratorEditUsernameButtonViewProps) => {
  const openPath = useOpenPath();
  const {theme} = useAppTheme();

  /**
   * Open the Edit Username screen for this user.
   */
  const onPress = () => {
    if (!username) {
      return;
    }
    openPath(AppPaths.moderateChangeUsername(userID));
  };

  return (
    <GroupContentRow>
      <PrimaryActionButton
        testID={'profileModerateEditUsername-button'}
        buttonText={'Edit Username'}
        icon={AppIcons.edituser}
        buttonColor={theme.colors.twitarrNeutralButton}
        disabled={disabled || !username}
        onPress={onPress}
      />
    </GroupContentRow>
  );
};
