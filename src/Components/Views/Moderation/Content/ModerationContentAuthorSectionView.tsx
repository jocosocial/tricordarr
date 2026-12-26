import {Children, type PropsWithChildren} from 'react';

import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {getModerateResourcePath} from '#src/Libraries/ModerationNavigation';

interface ModerationContentAuthorSectionViewProps extends PropsWithChildren {
  /**
   * Omit on the user moderate screen itself so the Moderate User row is not shown.
   */
  moderateUserID?: string;
}

/**
 * Section of Moderation content screens showing actions available against the author.
 * Draws nothing when there is neither a Moderate User row nor any children, so no empty group is shown.
 * @param moderateUserID - The user ID of the content author. Omit when already on that user's screen.
 * @param children - Additional screen-specific actions or content, each one a row.
 */
export const ModerationContentAuthorSectionView = ({
  moderateUserID,
  children,
}: ModerationContentAuthorSectionViewProps) => {
  const openPath = useOpenPath();
  if (!moderateUserID && Children.toArray(children).length === 0) {
    return null;
  }
  return (
    <RowGroup title={'Author'}>
      {moderateUserID ? (
        <NavigationListItem
          title={'Moderate User'}
          description={'Open the moderation screen for the content author.'}
          onPress={() => openPath(getModerateResourcePath('user', moderateUserID))}
        />
      ) : null}
      {children}
    </RowGroup>
  );
};
