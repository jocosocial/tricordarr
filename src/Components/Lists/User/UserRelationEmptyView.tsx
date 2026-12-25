import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {
  ModeratorBlockText,
  ModeratorMuteText,
  UserBlockText,
  UserFavoriteText,
  UserMuteText,
} from '#src/Components/Text/UserRelationsText';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useOpenDestination} from '#src/Hooks/UI/useOpenDestination';
import {USER_RELATION_EMPTY_TEXT, type UserRelationMode} from '#src/Queries/Users/UserRelationConstants';

interface UserRelationEmptyViewProps {
  mode: UserRelationMode;
}

const HOW_TO_ADD: Record<UserRelationMode, string> = {
  favorite: 'Find someone in the Directory, then swipe their row or favorite them from their profile.',
  mute: 'Find someone in the Directory, then swipe their row or mute them from their profile.',
  block: 'Find someone in the Directory, then swipe their row or block them from their profile.',
};

/**
 * What a favorites, mutes or blocks list says while it has nobody in it: what the list does, and how to add someone. In
 * pre-registration the Directory isn't available, and the search on the same screen takes its place.
 */
export const UserRelationEmptyView = ({mode}: UserRelationEmptyViewProps) => {
  const {commonStyles, styleDefaults} = useStyles();
  const {hasModerator} = usePrivilege();
  const {preRegistrationMode} = usePreRegistration();
  const openDestination = useOpenDestination();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          ...commonStyles.alignItemsCenter,
          padding: styleDefaults.marginSize,
          gap: styleDefaults.marginSize / 2,
        },
        text: {...commonStyles.textCenter},
      }),
    [commonStyles, styleDefaults.marginSize],
  );

  return (
    <View style={styles.container} testID={'userRelationEmpty'}>
      <Text variant={'titleMedium'} style={styles.text}>
        {USER_RELATION_EMPTY_TEXT[mode]}
      </Text>
      {mode === 'favorite' && <UserFavoriteText />}
      {mode === 'mute' && <UserMuteText />}
      {mode === 'mute' && hasModerator && <ModeratorMuteText />}
      {mode === 'block' && <UserBlockText />}
      {mode === 'block' && hasModerator && <ModeratorBlockText />}
      <Text style={styles.text}>
        {preRegistrationMode ? 'Enter their exact username above to favorite someone.' : HOW_TO_ADD[mode]}
      </Text>
      {!preRegistrationMode && (
        <PrimaryActionButton
          testID={'userRelationDirectory-button'}
          buttonText={'Open Directory'}
          onPress={() => openDestination('directory')}
        />
      )}
    </View>
  );
};
