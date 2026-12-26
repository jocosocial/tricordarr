import {useCallback, useState} from 'react';

/** What a karaoke search box needs, and the query it last submitted. */
export interface KaraokeSearchInput {
  /** What is typed in the box. */
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  /** What the list searches for. It changes only when the user submits, never while they type. */
  submittedQuery: string;
  onSearch: () => void;
  onClear: () => void;
}

/**
 * The state of one karaoke search box. Held by the screen rather than the list it filters, so the text survives the list
 * moving between one column and two.
 */
export const useKaraokeSearchInput = (): KaraokeSearchInput => {
  const [searchQuery, setSearchQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');

  const onSearch = useCallback(() => {
    setSubmittedQuery(searchQuery.trim());
  }, [searchQuery]);

  const onClear = useCallback(() => {
    setSearchQuery('');
    setSubmittedQuery('');
  }, []);

  return {searchQuery, setSearchQuery, submittedQuery, onSearch, onClear};
};
