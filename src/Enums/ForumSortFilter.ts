// https://github.com/jocosocial/swiftarr/blob/master/Sources/App/Site/SiteForumController.swift

export enum ForumSort {
  event = 'event',
  update = 'update',
  create = 'create',
  title = 'title',
}

export enum ForumSortDirection {
  ascending = 'ascending',
  descending = 'descending',
}

export enum ForumFilter {
  owned = 'owned',
  favorite = 'favorite',
  mute = 'mute',
  unread = 'unread',
}

/**
 * Sort keys for forum lists that span categories (`ForumSearchQuery`, `ForumListQuery`). Unlike
 * `ForumSort`, there is no `event` sort. Matches Swiftarr's `ForumListSort`.
 */
export enum ForumListSort {
  create = 'create',
  title = 'title',
  update = 'update',
}
