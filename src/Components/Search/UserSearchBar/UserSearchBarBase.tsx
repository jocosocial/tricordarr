import React from 'react';
import {View} from 'react-native';

import {SearchBarBase} from '#src/Components/Search/SearchBarBase';
import {UserSearchBarResults} from '#src/Components/Search/UserSearchBar/UserSearchBarResults';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface UserSearchBarBaseProps {
  /**
   * Current search query string
   */
  searchQuery: string;
  /**
   * Handler for search query changes
   */
  onChangeSearch: (query: string) => void;
  /**
   * Handler for clear action
   */
  onClear: () => void;
  /**
   * Handler for user selection
   */
  handlePress: (user: UserHeader) => void;
  /**
   * Query result data - optional array of UserHeaders
   */
  data?: UserHeader[];
  /**
   * Refetch function from the query hook
   */
  refetch: () => void;
  /**
   * Users to exclude from results
   */
  excludeHeaders?: UserHeader[];
  /**
   * Search bar label/placeholder
   */
  label?: string;
  /**
   * Whether to auto-search as user types
   */
  autoSearch?: boolean;
  /**
   * Whether to exclude the user's own profile from the results.
   * It still shows up but is disabled.
   */
  excludeSelf?: boolean;
  /** True while the search request is in flight. */
  loading?: boolean;
  /** Makes the search bar read-only. */
  disabled?: boolean;
  /** Drops the search bar's own outer margin, for use inside a form field that sits in a FormView. */
  flush?: boolean;
  /** Lets the results be swiped. See `UserSearchBarProps`. */
  swipeable?: boolean;
  testID: string;
}

/**
 * Base component for user search bars. Handles common UI rendering.
 * Specific search bar components should use this and provide their own query hooks and state management.
 */
export const UserSearchBarBaseComponent = ({
  searchQuery,
  onChangeSearch,
  onClear,
  handlePress,
  data,
  refetch,
  excludeHeaders = [],
  label = 'Search for users',
  autoSearch = true,
  excludeSelf = false,
  loading = false,
  disabled = false,
  flush = false,
  swipeable = false,
  testID,
}: UserSearchBarBaseProps) => {
  return (
    <View>
      <SearchBarBase
        testID={testID}
        placeholder={label}
        searchQuery={searchQuery}
        onChangeSearch={onChangeSearch}
        onClear={onClear}
        minLength={2}
        autoSearch={autoSearch}
        autoCapitalize={'none'}
        autoCorrect={false}
        spellCheck={false}
        onSearch={autoSearch ? undefined : refetch}
        loading={loading}
        disabled={disabled}
        flush={flush}
      />
      <UserSearchBarResults
        data={data}
        excludeHeaders={excludeHeaders}
        handlePress={handlePress}
        excludeSelf={excludeSelf}
        swipeable={swipeable}
      />
    </View>
  );
};
