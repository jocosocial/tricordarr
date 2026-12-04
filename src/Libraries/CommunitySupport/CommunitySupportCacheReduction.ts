import type {InfiniteData} from '@tanstack/react-query';

import type {CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';
import {
  filterItemsFromPages,
  findInPages,
  insertAtEdge,
  type PageItemAccessor,
  sortedInsertIntoPages,
  updateItemsInPages,
} from '#src/Libraries/CacheReduction';
import type {
  CommunitySupportActionData,
  CommunitySupportActionListData,
  CommunitySupportReportData,
  CommunitySupportReportListData,
  CommunitySupportReportListPageData,
} from '#src/Structs/ControllerStructs';

/**
 * Accessor for CommunitySupportReportListPageData pages.
 */
export const communitySupportReportAccessor: PageItemAccessor<
  CommunitySupportReportListPageData,
  CommunitySupportReportListData
> = {
  get: page => page.items,
  set: (page, items) => ({...page, items}),
};

/**
 * Accessor for CommunitySupportActionListData pages.
 */
export const communitySupportActionAccessor: PageItemAccessor<
  CommunitySupportActionListData,
  CommunitySupportActionData
> = {
  get: page => page.items,
  set: (page, items) => ({...page, items}),
};

/**
 * The filter params `useCommunitySupportReportsQuery` puts at `queryKey[1]` of a
 * `/communitysupport/reports` query. A missing or empty `status` means no filter.
 */
export interface CommunitySupportReportListParams {
  status?: CommunitySupportReportStatus[];
}

/**
 * Whether a report with the given status belongs in a list with the given filter params. The status
 * filter defines membership: a list filtered to open statuses does not hold a resolved report.
 */
export const reportMatchesParams = (
  params: CommunitySupportReportListParams | undefined,
  status: CommunitySupportReportStatus,
): boolean => !params?.status || params.status.length === 0 || params.status.includes(status);

/**
 * Add `delta` to the paginator total of every page. Totals are not adjusted by the item helpers in
 * CacheReduction, so callers that add or remove an item must do it here or the list's total drifts
 * until the next refetch.
 */
export const adjustPaginatorTotal = <TPage extends {paginator: {total: number}}>(
  data: InfiniteData<TPage>,
  delta: number,
): InfiniteData<TPage> => {
  if (delta === 0) {
    return data;
  }
  return {
    ...data,
    pages: data.pages.map(page => ({
      ...page,
      paginator: {...page.paginator, total: Math.max(0, page.paginator.total + delta)},
    })),
  };
};

/**
 * Builds the list row for a report from its full data.
 */
export const toReportListData = (
  report: CommunitySupportReportData,
  hasDiscussion = !!report.forumID,
): CommunitySupportReportListData => ({
  id: report.id,
  createdAt: report.createdAt,
  status: report.status,
  statusLabel: report.statusLabel,
  intent: report.intent,
  experienceLocation: report.experienceLocation,
  title: report.title,
  author: report.author,
  hasDiscussion,
});

/**
 * Prepend a newly filed report to a cached list, if the list's status filter says it belongs. A
 * report already in the list is left alone so a repeated apply can't duplicate it.
 */
export const applyCreatedReport = (
  data: InfiniteData<CommunitySupportReportListPageData>,
  params: CommunitySupportReportListParams | undefined,
  report: CommunitySupportReportData,
): InfiniteData<CommunitySupportReportListPageData> => {
  if (
    data.pages.length === 0 ||
    !reportMatchesParams(params, report.status) ||
    findInPages(data, communitySupportReportAccessor, existing => existing.id === report.id)
  ) {
    return data;
  }
  return adjustPaginatorTotal(insertAtEdge(data, communitySupportReportAccessor, toReportListData(report), 'start'), 1);
};

/**
 * Insert a report that just changed into a list whose filter now includes its status. The queue is
 * newest first by filing time. Returns the list unchanged when the filter excludes the report, when no
 * rows are loaded, or when the report is older than every loaded row while more rows remain unfetched.
 */
const insertEnteringReport = (
  data: InfiniteData<CommunitySupportReportListPageData>,
  params: CommunitySupportReportListParams | undefined,
  report: CommunitySupportReportData,
): InfiniteData<CommunitySupportReportListPageData> => {
  if (data.pages.length === 0 || !reportMatchesParams(params, report.status)) {
    return data;
  }
  const rows = data.pages.flatMap(page => page.items);
  const hasOlderRow = rows.some(row => row.createdAt <= report.createdAt);
  const isListComplete = rows.length >= data.pages[data.pages.length - 1].paginator.total;
  if (!hasOlderRow && !isListComplete) {
    return data;
  }
  const inserted = sortedInsertIntoPages(data, communitySupportReportAccessor, toReportListData(report), (a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  return adjustPaginatorTotal(inserted, 1);
};

/**
 * Apply an updated report (a status change, or a started discussion) to a cached list.
 *
 * - Present and still belongs: replaced in place. The queue is sorted by filing time, which a status
 *   change does not alter.
 * - Present but no longer belongs (its status left the filter): removed.
 * - Absent but belongs (its status just entered the filter): inserted in filing-time order, newest first.
 *   If it is older than every loaded row and more rows remain on the server, its place can't be known,
 *   so it is left for the next fetch.
 */
export const applyUpdatedReport = (
  data: InfiniteData<CommunitySupportReportListPageData>,
  params: CommunitySupportReportListParams | undefined,
  report: CommunitySupportReportData,
): InfiniteData<CommunitySupportReportListPageData> => {
  const isMatch = (existing: CommunitySupportReportListData) => existing.id === report.id;
  if (!findInPages(data, communitySupportReportAccessor, isMatch)) {
    return insertEnteringReport(data, params, report);
  }
  if (!reportMatchesParams(params, report.status)) {
    return adjustPaginatorTotal(
      filterItemsFromPages(data, communitySupportReportAccessor, existing => !isMatch(existing)),
      -1,
    );
  }
  return updateItemsInPages(data, communitySupportReportAccessor, existing =>
    isMatch(existing) ? toReportListData(report) : existing,
  );
};

/**
 * Prepend new action log entries to the cached log. Entries already in the log are left alone.
 * The log is newest first, so the given entries are inserted last-to-first to land newest on top.
 */
export const applyCreatedActions = (
  data: InfiniteData<CommunitySupportActionListData>,
  actions: CommunitySupportActionData[],
): InfiniteData<CommunitySupportActionListData> => {
  if (data.pages.length === 0) {
    return data;
  }
  const fresh = actions.filter(
    action => !findInPages(data, communitySupportActionAccessor, existing => existing.id === action.id),
  );
  if (fresh.length === 0) {
    return data;
  }
  let result = data;
  for (const action of [...fresh].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    result = insertAtEdge(result, communitySupportActionAccessor, action, 'start');
  }
  return adjustPaginatorTotal(result, fresh.length);
};

/**
 * Mark a report's row as having a discussion thread. The status filter is unaffected, so this applies
 * to every cached list the same way.
 */
export const applyDiscussionStarted = (
  data: InfiniteData<CommunitySupportReportListPageData>,
  reportID: string,
): InfiniteData<CommunitySupportReportListPageData> => {
  const isMatch = (existing: CommunitySupportReportListData) => existing.id === reportID;
  if (!findInPages(data, communitySupportReportAccessor, isMatch)) {
    return data;
  }
  return updateItemsInPages(data, communitySupportReportAccessor, existing =>
    isMatch(existing) ? {...existing, hasDiscussion: true} : existing,
  );
};
