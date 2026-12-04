import {createContext, useContext} from 'react';

import type {CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';

interface CommunitySupportFilterContextType {
  /** The statuses the report list shows. Empty, the default, means every status. */
  communitySupportStatuses: CommunitySupportReportStatus[];
  /** Adds the status to the filter, or removes it if it is already there. */
  toggleCommunitySupportStatus: (status: CommunitySupportReportStatus) => void;
  /** Clears the filter so every report shows. */
  clearCommunitySupportFilters: () => void;
  /** True when any status is selected. */
  anyCommunitySupportFilterActive: boolean;
}

/**
 * In-memory Community Support report list filter. Provided by `CommunitySupportFilterProvider`.
 */
export const CommunitySupportFilterContext = createContext(<CommunitySupportFilterContextType>{});

/**
 * The Community Support report list filter and its setters.
 */
export const useCommunitySupportFilter = () => useContext(CommunitySupportFilterContext);
