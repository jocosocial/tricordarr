import {createContext, type Dispatch, type SetStateAction, useContext} from 'react';

import type {FezChatCategory, FezType} from '#src/Enums/FezType';

interface SeamailFilterContextType {
  seamailChatCategories: FezChatCategory[];
  setSeamailChatCategories: Dispatch<SetStateAction<FezChatCategory[]>>;
  seamailOnlyNew: boolean | undefined;
  setSeamailOnlyNew: Dispatch<SetStateAction<boolean | undefined>>;
  seamailFavorite: boolean | undefined;
  setSeamailFavorite: Dispatch<SetStateAction<boolean | undefined>>;
  fezType: FezType[];
  /** The types the filter offers. */
  selectableChatCategories: FezChatCategory[];
}

export const SeamailFilterContext = createContext(<SeamailFilterContextType>{});

export const useSeamailFilter = () => useContext(SeamailFilterContext);
