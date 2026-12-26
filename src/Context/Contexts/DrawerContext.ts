import {createContext, type Dispatch, type ReactNode, type SetStateAction, useContext} from 'react';

interface DrawerContextType {
  /**
   * Whether the drawer is open over the content: the modal drawer on a phone, the widened navigation rail on a tablet.
   * It always starts closed, and navigating closes it.
   */
  drawerOpen: boolean;
  setDrawerOpen: Dispatch<SetStateAction<boolean>>;
  getLeftMainHeaderButtons: () => ReactNode;
  getLeftBackHeaderButtons: () => ReactNode;
}

export const DrawerContext = createContext(<DrawerContextType>{});

export const useDrawer = () => useContext(DrawerContext);
