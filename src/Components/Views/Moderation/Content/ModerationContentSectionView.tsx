import React, {type PropsWithChildren} from 'react';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {GroupContentRow, RowGroup} from '#src/Components/Lists/RowGroup';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

interface ModerationContentSectionViewProps extends PropsWithChildren {
  onViewInContext: () => void;
  testIDPrefix: string;
  disabled?: boolean;
}

/**
 * Content section on a content moderate screen: preview rows, then View in Context. Each child is a row of the
 * group, so a preview that is not a group-aware row should be wrapped in `GroupContentRow` by the caller.
 */
export const ModerationContentSectionView = ({
  onViewInContext,
  testIDPrefix,
  disabled,
  children,
}: ModerationContentSectionViewProps) => {
  const {theme} = useAppTheme();

  return (
    <RowGroup title={'Content'}>
      {children}
      <GroupContentRow>
        <PrimaryActionButton
          testID={`${testIDPrefix}View-button`}
          buttonText={'View in Context'}
          buttonColor={theme.colors.twitarrNeutralButton}
          disabled={disabled}
          onPress={onViewInContext}
        />
      </GroupContentRow>
    </RowGroup>
  );
};
