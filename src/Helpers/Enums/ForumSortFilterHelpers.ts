import {ForumFilter, ForumListSort, ForumSort, ForumSortDirection} from '#src/Enums/ForumSortFilter';
import {ForumRelationQueryType} from '#src/Queries/Forum/ForumThreadRelationQueries';

/**
 * Display helpers for forum sort orders.
 */
export const ForumSortHelpers = {
  /**
   * User-facing label for a sort order. 'None' when unset.
   */
  getLabel: (sort?: ForumSort) => {
    switch (sort) {
      case ForumSort.event:
        return 'Event Time';
      case ForumSort.update:
        return 'Most Recent Post';
      case ForumSort.create:
        return 'Creation Time';
      case ForumSort.title:
        return 'Title';
      default:
        return 'None';
    }
  },
  /**
   * The sort a list that spans categories accepts. Those routes reject `event`, which only applies
   * within an event category, so it (and an unset sort) gives `undefined`.
   */
  toListSort: (sort?: ForumSort): ForumListSort | undefined => {
    switch (sort) {
      case ForumSort.create:
        return ForumListSort.create;
      case ForumSort.title:
        return ForumListSort.title;
      case ForumSort.update:
        return ForumListSort.update;
      default:
        return undefined;
    }
  },
} as const;

/**
 * Display helpers for forum sort directions.
 */
export const ForumSortDirectionHelpers = {
  /**
   * User-facing label for a sort direction. 'None' when unset.
   */
  getLabel: (direction?: ForumSortDirection) => {
    switch (direction) {
      case ForumSortDirection.ascending:
        return 'Ascending';
      case ForumSortDirection.descending:
        return 'Descending';
      default:
        return 'None';
    }
  },
} as const;

/**
 * Maps forum filters to their relation query types.
 */
export const ForumFilterHelpers = {
  /**
   * Relation query type that serves this filter.
   */
  toRelation: (f: ForumFilter) => {
    switch (f) {
      case ForumFilter.favorite:
        return ForumRelationQueryType.favorites;
      case ForumFilter.owned:
        return ForumRelationQueryType.owner;
      case ForumFilter.mute:
        return ForumRelationQueryType.mutes;
      case ForumFilter.unread:
        return ForumRelationQueryType.unread;
    }
  },
} as const;
