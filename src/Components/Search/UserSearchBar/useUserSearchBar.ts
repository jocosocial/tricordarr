import {NavigationRouteContext} from '@react-navigation/native';
import React from 'react';

import type {UserSearchBarProps} from '#src/Components/Search/UserSearchBar/UserSearchBarTypes';
import {getRestoredSearch, rememberSearch} from '#src/Libraries/SearchRestoration';
import type {UserHeader} from '#src/Structs/ControllerStructs';

// Hey cool Cursor showed me something neat.
type Props = Pick<UserSearchBarProps, 'onPress' | 'clearOnPress' | 'restoreSearch'>;

/**
 * Common hook for user search bar state and handlers
 */
export const useUserSearchBar = ({onPress, clearOnPress = false, restoreSearch = false}: Props) => {
  const routeKey = React.useContext(NavigationRouteContext)?.key;
  const restoreKey = restoreSearch ? routeKey : undefined;
  const [searchQuery, setSearchQuery] = React.useState(() => (restoreKey && getRestoredSearch(restoreKey)) || '');

  const onChangeSearch = (query: string) => {
    setSearchQuery(query);
    if (restoreKey) {
      rememberSearch(restoreKey, query);
    }
  };

  const handlePress = (user: UserHeader) => {
    onPress(user);
    if (clearOnPress) {
      onChangeSearch('');
    }
  };

  const onClear = () => {
    onChangeSearch('');
  };

  return {
    searchQuery,
    onChangeSearch,
    handlePress,
    onClear,
  };
};
