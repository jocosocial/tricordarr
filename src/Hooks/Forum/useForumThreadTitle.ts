import {useForumThreadQuery} from '#src/Queries/Forum/ForumThreadQueries';

/**
 * The title of a forum thread looked up by ID, for screens that take only a `forumID` route param. Reads the
 * thread the user just came from out of the cache without refetching it. Undefined without an ID and until the
 * thread loads.
 */
export const useForumThreadTitle = (forumID: string | undefined): string | undefined => {
  const {data} = useForumThreadQuery(forumID, undefined, {
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
  return data?.pages[0]?.title;
};
