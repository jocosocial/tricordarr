import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {PostDetailData, PostDetailDataSchema} from '#src/Structs/ControllerStructs';

export const useForumPostQuery = (postID: string) => {
  return useTokenAuthQuery<PostDetailData>(`/forum/post/${postID}`, {schema: PostDetailDataSchema});
};
