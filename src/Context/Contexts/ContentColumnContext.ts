import {createContext, useContext} from 'react';

import type {ContentColumnWidth} from '#src/Hooks/Layout/useColumnWidth';

export interface ContentColumnContextType {
  /** True beneath anything that has capped the width to the content column. */
  isWithinContentColumn: boolean;
  /** Which column AppView capped to, for a scroll container that takes the cap over. */
  contentWidth?: Exclude<ContentColumnWidth, 'full'>;
  /**
   * Offered only by an AppView wrapper that is capping. A scroll container calls it (in a layout effect) to
   * cap its own content instead, so the scroll view spans the window and its indicator sits at the window
   * edge, and AppView then lets its wrapper go full width. Returns the release.
   */
  claimColumn?: () => () => void;
}

export const ContentColumnContext = createContext<ContentColumnContextType>({isWithinContentColumn: false});

/** The nearest content column: whether the width is already capped, and the claim offered by a capping AppView. */
export const useContentColumn = () => useContext(ContentColumnContext);
