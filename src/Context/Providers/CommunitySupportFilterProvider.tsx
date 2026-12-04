import React, {type PropsWithChildren, useCallback, useMemo, useState} from 'react';

import {CommunitySupportFilterContext} from '#src/Context/Contexts/CommunitySupportFilterContext';
import type {CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';

/**
 * In-memory filter state for the Community Support report list. Starts with no statuses selected, which
 * shows every report, matching the server. Resets on app restart.
 */
export const CommunitySupportFilterProvider = ({children}: PropsWithChildren) => {
  const [communitySupportStatuses, setCommunitySupportStatuses] = useState<CommunitySupportReportStatus[]>([]);

  const toggleCommunitySupportStatus = useCallback((status: CommunitySupportReportStatus) => {
    setCommunitySupportStatuses(previous =>
      previous.includes(status) ? previous.filter(s => s !== status) : [...previous, status],
    );
  }, []);

  const clearCommunitySupportFilters = useCallback(() => {
    setCommunitySupportStatuses([]);
  }, []);

  const value = useMemo(
    () => ({
      communitySupportStatuses,
      toggleCommunitySupportStatus,
      clearCommunitySupportFilters,
      anyCommunitySupportFilterActive: communitySupportStatuses.length > 0,
    }),
    [communitySupportStatuses, toggleCommunitySupportStatus, clearCommunitySupportFilters],
  );

  return <CommunitySupportFilterContext.Provider value={value}>{children}</CommunitySupportFilterContext.Provider>;
};
