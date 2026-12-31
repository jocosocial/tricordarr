import {createContext, useContext} from 'react';

/**
 * Whether a row is drawn directly inside a `RowGroup`. Rows such as `SwitchRow` and `DataFieldListItem` lay
 * themselves out for a group (own padding, value on the right) when this is true, and as a plain form item when
 * it is false. `FormView` resets it, so a field inside a form column inside a group keeps the form layout.
 */
export const RowGroupContext = createContext(false);

export const useInsideRowGroup = () => useContext(RowGroupContext);

/**
 * Points out the enclosing row of a `RowGroup`, or stops doing so. Unlike `RowGroupContext` it reaches through a
 * `FormView`, so anything in the row can use it. Undefined outside a group.
 */
export const RowHighlightContext = createContext<((isHighlighted: boolean) => void) | undefined>(undefined);

export const useRowHighlight = () => useContext(RowHighlightContext);
