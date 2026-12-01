import {createContext, useContext} from 'react';

import {CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';

interface CommunitySupportFilterContextType {
  /** The statuses the report list shows. Defaults to the open ones. Empty means every status. */
  communitySupportStatuses: CommunitySupportReportStatus[];
  /** Adds the status to the filter, or removes it if it is already there. */
  toggleCommunitySupportStatus: (status: CommunitySupportReportStatus) => void;
  /** Puts the filter back to showing open reports. */
  clearCommunitySupportFilters: () => void;
  /** True when the filter differs from its default of open reports. */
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
