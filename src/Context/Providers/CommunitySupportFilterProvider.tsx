import React, {PropsWithChildren, useCallback, useMemo, useState} from 'react';

import {CommunitySupportFilterContext} from '#src/Context/Contexts/CommunitySupportFilterContext';
import {CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';

/**
 * In-memory filter state for the Community Support report list. Resets on app restart.
 */
export const CommunitySupportFilterProvider = ({children}: PropsWithChildren) => {
  const [communitySupportStatuses, setCommunitySupportStatuses] = useState<CommunitySupportReportStatus[]>(
    CommunitySupportReportStatus.openStatuses(),
  );

  const toggleCommunitySupportStatus = useCallback((status: CommunitySupportReportStatus) => {
    setCommunitySupportStatuses(previous =>
      previous.includes(status) ? previous.filter(s => s !== status) : [...previous, status],
    );
  }, []);

  const clearCommunitySupportFilters = useCallback(() => {
    setCommunitySupportStatuses(CommunitySupportReportStatus.openStatuses());
  }, []);

  const value = useMemo(() => {
    const openStatuses = CommunitySupportReportStatus.openStatuses();
    return {
      communitySupportStatuses,
      toggleCommunitySupportStatus,
      clearCommunitySupportFilters,
      anyCommunitySupportFilterActive:
        communitySupportStatuses.length !== openStatuses.length ||
        openStatuses.some(status => !communitySupportStatuses.includes(status)),
    };
  }, [communitySupportStatuses, toggleCommunitySupportStatus, clearCommunitySupportFilters]);

  return <CommunitySupportFilterContext.Provider value={value}>{children}</CommunitySupportFilterContext.Provider>;
};
