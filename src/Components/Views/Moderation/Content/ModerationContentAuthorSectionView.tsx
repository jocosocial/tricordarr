import type {PropsWithChildren} from 'react';
import {View} from 'react-native';

import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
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
 * @param moderateUserID - The user ID of the content author. Omit when already on that user's screen.
 * @param children - Additional screen-specific actions or content.
 */
export const ModerationContentAuthorSectionView = ({
  moderateUserID,
  children,
}: ModerationContentAuthorSectionViewProps) => {
  const openPath = useOpenPath();
  return (
    <View>
      <ListSection>
        <ListSubheader>Author</ListSubheader>
      </ListSection>
      {moderateUserID && (
        <NavigationListItem
          title={'Moderate User'}
          description={'Open the moderation screen for the content author.'}
          onPress={() => openPath(getModerateResourcePath('user', moderateUserID))}
        />
      )}
      {children}
    </View>
  );
};
