import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {usePhotostreamCacheReducer} from '#src/Hooks/Photostream/usePhotostreamCacheReducer';
import {PHOTOSTREAM_UPLOAD_ENDPOINT} from '#src/Queries/Photostream/PhotostreamCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {
  type PhotostreamImageData,
  PhotostreamImageDataSchema,
  type PhotostreamUploadData,
} from '#src/Structs/ControllerStructs';

interface PhotostreamImageMutationProps {
  imageUploadData: PhotostreamUploadData;
}

/**
 * Uploads a photostream image. The response is the created image, so onSuccess prepends it to the stream
 * caches instead of paying for a refetch on the ship network.
 */
export const usePhotostreamImageUploadMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {prependImage} = usePhotostreamCacheReducer();

  const queryHandler = async ({imageUploadData}: PhotostreamImageMutationProps) => {
    return await apiPost<PhotostreamImageData, PhotostreamUploadData>(PHOTOSTREAM_UPLOAD_ENDPOINT, imageUploadData, {
      schema: PhotostreamImageDataSchema,
    });
  };

  return useTokenAuthMutation(queryHandler, {
    meta: {inlineRateLimitNotice: true},
    onSuccess: response => prependImage(response.data),
  });
};

/**
 * Moderators can delete photostream photos. Authors cannot delete their own, so there is
 * no user-facing delete. Per cfry 2024/08/27: letting users delete increases the chance
 * people will try posting bad photos and quickly deleting them before they can be reported.
 *
 * Prefer `usePhotostreamModerationDeleteMutation` in `#src/Queries/Moderation/ModerationMutations`.
 */
