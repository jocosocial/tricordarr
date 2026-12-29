import type {InfiniteData} from '@tanstack/react-query';

import {
  adjustPaginatorTotal,
  filterItemsFromPages,
  findInPages,
  insertSortedWithinLoaded,
  type PageItemAccessor,
  updateItemsInPages,
} from '#src/Libraries/CacheReduction';
import type {PerformerData, PerformerHeaderData, PerformerResponseData} from '#src/Structs/ControllerStructs';

/** Accessor for PerformerResponseData pages (performers is required). */
/** What `/performer/self` returns for a user without a profile. It has no ID. */
export const EMPTY_PERFORMER: PerformerData = {
  header: {name: '', isOfficialPerformer: false},
  yearsAttended: [],
  scrapedEventRefs: [],
  events: [],
};

const performerListAccessor: PageItemAccessor<PerformerResponseData, PerformerHeaderData> = {
  get: page => page.performers,
  set: (page, items) => ({...page, performers: items}),
};

/** What Swiftarr sorts the performer lists by: the last word of the name, in upper case. */
const getSortKey = (header: PerformerHeaderData): string =>
  (header.name.split(' ').filter(Boolean).pop() ?? header.name).toUpperCase();

/** Ascending comparator matching the server's list order. */
const bySortKey = (a: PerformerHeaderData, b: PerformerHeaderData) => getSortKey(a).localeCompare(getSortKey(b));

/**
 * Remove a performer from every page of a list cache and lower the paginator total by the number of
 * rows actually removed.
 */
export const removePerformerFromPages = (
  data: InfiniteData<PerformerResponseData>,
  performerID: string,
): InfiniteData<PerformerResponseData> => {
  const filtered = filterItemsFromPages(data, performerListAccessor, p => p.id !== performerID);
  const countRows = (d: InfiniteData<PerformerResponseData>) =>
    d.pages.reduce((sum, page) => sum + page.performers.length, 0);
  return adjustPaginatorTotal(filtered, countRows(filtered) - countRows(data));
};

/**
 * Put a created or edited performer in a list cache. It stays where it is unless its new name sorts elsewhere, and a
 * performer whose place is on a page that isn't loaded is left for that page to bring.
 */
export const upsertPerformerInPages = (
  data: InfiniteData<PerformerResponseData>,
  header: PerformerHeaderData,
): InfiniteData<PerformerResponseData> => {
  if (!header.id || data.pages.length === 0) {
    return data;
  }
  const existing = findInPages(data, performerListAccessor, p => p.id === header.id);
  if (existing && getSortKey(existing) === getSortKey(header)) {
    return updateItemsInPages(data, performerListAccessor, p => (p.id === header.id ? header : p));
  }
  return insertSortedWithinLoaded(removePerformerFromPages(data, header.id), performerListAccessor, header, bySortKey);
};
