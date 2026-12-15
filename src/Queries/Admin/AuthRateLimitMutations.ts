import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {type AuthRateLimitClearData, AuthRateLimitClearDataSchema} from '#src/Structs/AdminControllerStructs';

/**
 * Clears every current auth rate limit lockout on the server. TwitarrTeam and above.
 */
export const useClearAuthRateLimitsMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();

  // No query caches lockouts, so there is nothing to update or invalidate on success.
  const mutationFn = async () => {
    const response = await apiPost<AuthRateLimitClearData>('/admin/authratelimits/clear', undefined, {
      schema: AuthRateLimitClearDataSchema,
    });
    return response.data;
  };

  return useTokenAuthMutation(mutationFn);
};
