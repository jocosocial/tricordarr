import React from 'react';
import type {StyleProp, ViewStyle} from 'react-native';

import {AppChip} from '#src/Components/Chips/AppChip';
import {useStyles} from '#src/Context/Contexts/StyleContext';

interface KeywordChipProps {
  onPress?: () => void;
  onClose?: () => void;
  keyword: string;
  style?: StyleProp<ViewStyle>;
}
export const KeywordChip = ({keyword, onPress, onClose, style}: KeywordChipProps) => {
  const {commonStyles} = useStyles();
  const defaultChipStyle = {
    ...commonStyles.marginBottomSmall,
    ...commonStyles.marginRightSmall,
  };
  return (
    <AppChip onPress={onPress} onClose={onClose} style={[defaultChipStyle, style]}>
      {keyword}
    </AppChip>
  );
};
