import type {
  FezData,
  FezPostData,
  ForumData,
  PhotostreamImageData,
  PostData,
  QuartermasterData,
  UserHeader,
} from '#src/Structs/ControllerStructs';

/**
 * The content being reported, as the reporter's own view of it. Passed to the report screen as a route param so it
 * can preview the content with the same list items used elsewhere. Reporters cannot use the moderator queries.
 */
export type ReportContent =
  | {kind: 'forumPost'; data: PostData}
  | {kind: 'forum'; data: ForumData}
  | {kind: 'fez'; data: FezData}
  | {kind: 'fezPost'; data: FezPostData}
  | {kind: 'photostream'; data: PhotostreamImageData}
  | {kind: 'user'; data: UserHeader}
  | {kind: 'quartermaster'; data: QuartermasterData};
