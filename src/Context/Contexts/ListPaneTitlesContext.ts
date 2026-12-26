import {createContext, useContext} from 'react';

/**
 * Whether the `NavigationListItem`s inside leave out their descriptions while the screen is in the list pane of a split
 * view. For a menu of pages whose titles say enough beside the page that opens, such as Settings and the Help manual. In
 * one pane, on a phone or a narrow window, the descriptions stay. A list whose rows need their descriptions to be chosen
 * from, such as the forum categories, leaves it unset.
 */
export const ListPaneTitlesContext = createContext(false);

/** Whether rows here show only their titles in the list pane. See `ListPaneTitlesContext`. */
export const useListPaneTitles = () => useContext(ListPaneTitlesContext);
