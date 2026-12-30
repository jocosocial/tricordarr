import React, {type PropsWithChildren, useEffect, useMemo, useState} from 'react';

import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {SeamailFilterContext} from '#src/Context/Contexts/SeamailFilterContext';
import {FezChatCategory} from '#src/Enums/FezType';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';

export const SeamailFilterProvider = ({children}: PropsWithChildren) => {
  const {appConfig} = useConfig();
  const [seamailChatCategories, setSeamailChatCategories] = useState<FezChatCategory[]>([]);
  const [seamailOnlyNew, setSeamailOnlyNew] = useState<boolean | undefined>(undefined);
  const [seamailFavorite, setSeamailFavorite] = useState<boolean | undefined>(undefined);
  const includeLfgs = appConfig.userPreferences.seamailIncludeLfgs ?? true;
  const includePrivateEvents = appConfig.userPreferences.seamailIncludePrivateEvents ?? true;

  const allowedCategories = useMemo(
    () => FezTypeHelpers.allowedChatCategories(includeLfgs, includePrivateEvents),
    [includeLfgs, includePrivateEvents],
  );

  /**
   * Drop LFG from the active type filter when that category is disabled in Chat Settings.
   */
  useEffect(() => {
    if (!includeLfgs) {
      setSeamailChatCategories(prev =>
        prev.includes(FezChatCategory.lfg) ? prev.filter(c => c !== FezChatCategory.lfg) : prev,
      );
    }
  }, [includeLfgs]);

  // Private events can be picked as a filter even when Chat Settings leaves them out of the unfiltered list: this is
  // where unread private events are found.
  const selectableCategories = useMemo(() => FezTypeHelpers.allowedChatCategories(includeLfgs, true), [includeLfgs]);

  const activeChatCategories = useMemo(
    () => seamailChatCategories.filter(c => selectableCategories.includes(c)),
    [seamailChatCategories, selectableCategories],
  );

  const fezType = useMemo(
    () =>
      FezTypeHelpers.fezTypesForChatCategories(
        activeChatCategories,
        activeChatCategories.length > 0 ? selectableCategories : allowedCategories,
      ),
    [activeChatCategories, allowedCategories, selectableCategories],
  );

  return (
    <SeamailFilterContext.Provider
      value={{
        seamailChatCategories: activeChatCategories,
        setSeamailChatCategories,
        seamailOnlyNew,
        setSeamailOnlyNew,
        seamailFavorite,
        setSeamailFavorite,
        fezType,
        selectableChatCategories: selectableCategories,
      }}>
      {children}
    </SeamailFilterContext.Provider>
  );
};
