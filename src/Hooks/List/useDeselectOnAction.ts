import {useCallback, useEffect, useRef} from 'react';

import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useSelection} from '#src/Context/Contexts/SelectionContext';
import {SelectionActions} from '#src/Context/Reducers/SelectionReducer';
import {shouldDeselectAfterAction} from '#src/Libraries/Selection';
import type {Selectable} from '#src/Types/Selectable';

/** Reports a finished bulk action. Navigation has no requests, so it passes no results. */
export type BulkActionHandler = (actedOn: Selectable[], results?: PromiseSettledResult<unknown>[]) => void;

/**
 * Leaves selection mode after a bulk action, if the user's Deselect on Action setting asks for it. Call it from inside
 * the screen's SelectionProvider and hand the result to the header buttons, which render outside of it.
 */
export const useDeselectOnAction = (): BulkActionHandler => {
  const {appConfig} = useConfig();
  const {selectedItems, dispatchSelectedItems, setEnableSelection} = useSelection();
  const enabled = appConfig.userPreferences.deselectOnAction;
  // An action outlives the render that started it, so compare against the selection as it is when the action ends.
  const selectedRef = useRef(selectedItems);

  useEffect(() => {
    selectedRef.current = selectedItems;
  }, [selectedItems]);

  return useCallback(
    (actedOn, results = []) => {
      if (!shouldDeselectAfterAction(enabled, results, actedOn, selectedRef.current)) return;
      dispatchSelectedItems({type: SelectionActions.clear});
      setEnableSelection(false);
    },
    [enabled, dispatchSelectedItems, setEnableSelection],
  );
};
