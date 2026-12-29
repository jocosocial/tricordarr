import React, {useState} from 'react';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import type {BulkActionHandler} from '#src/Hooks/List/useDeselectOnAction';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useUserCacheReducer} from '#src/Hooks/User/useUserCacheReducer';
import {AppPaths} from '#src/Libraries/AppPaths';
import {joinHeaderUserIDs} from '#src/Libraries/Users/UserIDList';
import {useUserBlockMutation} from '#src/Queries/Users/UserBlockMutations';
import {useUserFavoriteMutation} from '#src/Queries/Users/UserFavoriteMutations';
import {useUserMuteMutation} from '#src/Queries/Users/UserMuteMutations';
import {USER_RELATION_ACTIONS, type UserRelationMode} from '#src/Queries/Users/UserRelationConstants';
import type {UserHeader} from '#src/Structs/ControllerStructs';
import type {Selectable} from '#src/Types/Selectable';

interface UserListSelectionHeaderButtonsProps {
  mode: UserRelationMode;
  items: UserHeader[];
  selectedItems: Selectable[];
  onActionComplete: BulkActionHandler;
}

export const UserListSelectionHeaderButtons = (props: UserListSelectionHeaderButtonsProps) => {
  const {commonStyles} = useStyles();
  const openPath = useOpenPath();
  const favoriteMutation = useUserFavoriteMutation();
  const muteMutation = useUserMuteMutation();
  const blockMutation = useUserBlockMutation();
  const {preRegistrationMode} = usePreRegistration();
  const {primeHeaders} = useUserCacheReducer();
  // Guards only the Remove button: Seamail/Event are pure navigation, not mutations. Without this
  // a fast repeat tap re-fires the batch remove. See #533.
  const [busy, setBusy] = useState(false);

  const resolveUserHeaders = (): UserHeader[] =>
    props.selectedItems
      .map(selected => props.items.find(item => item.userID === selected.id))
      .filter((h): h is UserHeader => h !== undefined);

  const handleRemove = async () => {
    setBusy(true);
    const mutations = props.selectedItems.map(selectedItem => {
      const sourceItem = props.items.find(item => item.userID === selectedItem.id);
      if (!sourceItem) return Promise.resolve();
      const removeAction = USER_RELATION_ACTIONS[props.mode].remove;
      if (props.mode === 'favorite') {
        return favoriteMutation.mutateAsync({action: removeAction as 'unfavorite', header: sourceItem, isBulk: true});
      } else if (props.mode === 'mute') {
        return muteMutation.mutateAsync({action: removeAction as 'unmute', header: sourceItem, isBulk: true});
      } else {
        return blockMutation.mutateAsync({action: removeAction as 'unblock', header: sourceItem, isBulk: true});
      }
    });
    // The mutation hooks own the cache writes; allSettled only waits so the controls stay disabled.
    const results = await Promise.allSettled(mutations);
    setBusy(false);
    props.onActionComplete(props.selectedItems, results);
  };

  const handleSeamail = () => {
    primeHeaders(resolveUserHeaders());
    openPath(AppPaths.seamailCreate({initialUserIDs: joinHeaderUserIDs(resolveUserHeaders())}));
    props.onActionComplete(props.selectedItems);
  };

  const handleEvent = () => {
    primeHeaders(resolveUserHeaders());
    openPath(AppPaths.personalEventCreate({initialUserIDs: joinHeaderUserIDs(resolveUserHeaders())}));
    props.onActionComplete(props.selectedItems);
  };

  const disableButtons = props.selectedItems.length === 0;

  return (
    <MaterialHeaderButtons>
      {!preRegistrationMode && props.mode === 'favorite' && (
        <>
          <Item
            iconName={AppIcons.seamail}
            title={'Seamail'}
            onPress={handleSeamail}
            disabled={disableButtons}
            style={disableButtons ? commonStyles.disabled : undefined}
            testID={'userListSelectionSeamail-headerButton'}
          />
          <Item
            iconName={AppIcons.eventCreate}
            title={'Event'}
            onPress={handleEvent}
            disabled={disableButtons}
            style={disableButtons ? commonStyles.disabled : undefined}
            testID={'userListSelectionEvent-headerButton'}
          />
        </>
      )}
      <Item
        iconName={AppIcons.delete}
        title={'Remove'}
        onPress={handleRemove}
        disabled={disableButtons || busy}
        style={disableButtons || busy ? commonStyles.disabled : undefined}
        testID={'userListSelectionRemove-headerButton'}
      />
    </MaterialHeaderButtons>
  );
};
