import React from 'react';
import {TouchableOpacity} from 'react-native';
import {Avatar} from 'react-native-paper';

import {AvatarImage} from '#src/Components/Images/AvatarImage';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {FezData} from '#src/Structs/ControllerStructs';

interface FezAvatarImageProps {
  fez: FezData;
}

/**
 * The picture of a chat in a list. A tap opens what it pictures: the chat's LFG or private event, or the other person's
 * profile. A group seamail pictures nothing to open.
 */
export const FezAvatarImage = ({fez}: FezAvatarImageProps) => {
  const {styleDefaults} = useStyles();
  const {currentUserID} = useSession();
  const openPath = useOpenPath();
  const {theme} = useAppTheme();

  const parentPath = AppPaths.fezParent(fez);
  if (parentPath) {
    const isLfg = FezTypeHelpers.isLFGType(fez.fezType);
    return (
      <TouchableOpacity
        onPress={() => openPath(parentPath, {mode: 'popToOrPush'})}
        accessibilityRole={'button'}
        accessibilityLabel={isLfg ? 'Open LFG' : 'Open event'}
        testID={isLfg ? 'fezChatLfg-button' : 'fezChatEvent-button'}>
        <Avatar.Icon
          size={styleDefaults.avatarSize}
          icon={isLfg ? AppIcons.lfg : AppIcons.personalEvent}
          color={theme.colors.background}
        />
      </TouchableOpacity>
    );
  }

  const otherParticipants = fez.members?.participants.filter(p => p.userID !== currentUserID) || [];

  // More than 1 other person makes this a group chat.
  // 0 others is probably an error but to deal with it, we make it a chat with yourself.
  if (otherParticipants.length > 1) {
    return <Avatar.Icon size={styleDefaults.avatarSize} icon={AppIcons.group} color={theme.colors.background} />;
  } else if (otherParticipants.length === 0) {
    return <Avatar.Icon size={styleDefaults.avatarSize} icon={AppIcons.error} />;
  }

  const onPress = () => {
    openPath(AppPaths.userProfile(otherParticipants[0].userID));
  };

  return (
    <TouchableOpacity onPress={onPress}>
      <AvatarImage userHeader={otherParticipants[0]} />
    </TouchableOpacity>
  );
};
