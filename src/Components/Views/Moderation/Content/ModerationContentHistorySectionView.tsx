import React from 'react';
import {Text} from 'react-native-paper';

import {GroupContentRow, RowGroup} from '#src/Components/Lists/RowGroup';

interface ModerationEdit {
  editID: string;
}

interface ModerationContentHistorySectionViewProps<T extends ModerationEdit> {
  edits: T[];
  renderEdit: (edit: T) => React.ReactNode;
  header?: string;
  emptyText?: string;
}

/**
 * Edit-history section on a content moderate screen. Renders a heading and an empty message, or one row per edit.
 */
const ModerationContentHistorySectionViewInternal = <T extends ModerationEdit>({
  edits,
  renderEdit,
  header = 'Edit History',
  emptyText = 'No previous edits.',
}: ModerationContentHistorySectionViewProps<T>) => {
  return (
    <RowGroup title={header}>
      {edits.length === 0 ? (
        <GroupContentRow>
          <Text>{emptyText}</Text>
        </GroupContentRow>
      ) : (
        edits.map(edit => <GroupContentRow key={edit.editID}>{renderEdit(edit)}</GroupContentRow>)
      )}
    </RowGroup>
  );
};

export const ModerationContentHistorySectionView = React.memo(
  ModerationContentHistorySectionViewInternal,
) as typeof ModerationContentHistorySectionViewInternal;
