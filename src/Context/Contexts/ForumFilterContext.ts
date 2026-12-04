import {createContext, type Dispatch, type SetStateAction, useContext} from 'react';

import type {ForumFilter, ForumSort, ForumSortDirection} from '#src/Enums/ForumSortFilter';

interface ForumFilterContextType {
  forumSortOrder?: ForumSort;
  setForumSortOrder: Dispatch<SetStateAction<ForumSort | undefined>>;
  forumFilter?: ForumFilter;
  setForumFilter: Dispatch<SetStateAction<ForumFilter | undefined>>;
  forumSortDirection?: ForumSortDirection;
  setForumSortDirection: Dispatch<SetStateAction<ForumSortDirection | undefined>>;
}

export const ForumFilterContext = createContext(<ForumFilterContextType>{});

export const useForumFilter = () => useContext(ForumFilterContext);
