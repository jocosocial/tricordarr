import {ADMIN_BULK_USER_VERIFY_ENDPOINT} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {
  type BulkUserUpdateVerificationData,
  BulkUserUpdateVerificationDataSchema,
} from '#src/Structs/AdminControllerStructs';

export const useBulkUserVerifyQuery = (options = {}) => {
  return useTokenAuthQuery<BulkUserUpdateVerificationData>(ADMIN_BULK_USER_VERIFY_ENDPOINT, {
    ...options,
    schema: BulkUserUpdateVerificationDataSchema,
  });
};
