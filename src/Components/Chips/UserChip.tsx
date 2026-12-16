import React from 'react';

import {AppChip} from '#src/Components/Chips/AppChip';
import {AvatarImage} from '#src/Components/Images/AvatarImage';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import type {UserHeader} from '#src/Structs/ControllerStructs';

type UserChipProps = {
  onClose?: () => void;
  disabled?: boolean;
  userHeader: UserHeader;
  onPress?: () => void;
};

export const UserChip = ({userHeader, onClose, disabled, onPress}: UserChipProps) => {
  const {commonStyles} = useStyles();

  const getAvatar = React.useCallback(() => <AvatarImage userHeader={userHeader} />, [userHeader]);

  return (
    <AppChip style={commonStyles.chip} icon={getAvatar} disabled={disabled} onClose={onClose} onPress={onPress}>
      {userHeader.username}
    </AppChip>
  );
};
