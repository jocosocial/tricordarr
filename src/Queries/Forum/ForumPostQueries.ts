import {getForumPostEndpoint} from '#src/Queries/Forum/ForumCacheKeys';
import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {type PostDetailData, PostDetailDataSchema} from '#src/Structs/ControllerStructs';

export const useForumPostQuery = (postID: string) => {
  return useTokenAuthQuery<PostDetailData>(getForumPostEndpoint(postID), {schema: PostDetailDataSchema});
};
