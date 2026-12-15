import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {
  getPerformerBulkVerifyCacheKeys,
  getPerformerImportResultCacheKeys,
  getPerformerLinkVerifyCacheKeys,
  isPerformerDetailQueryKey,
} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import type {BulkPerformerApplyQuery} from '#src/Structs/QueryStructs';

const JSON_UPLOAD_CONFIG = {
  headers: {'Content-Type': 'application/json'},
  maxBodyLength: Infinity,
  maxContentLength: Infinity,
};

/**
 * Invalidates the staged-import views and, after an apply, the public performer and event caches that
 * the import changed.
 */
const useInvalidatePerformerImport = () => {
  const queryClient = useQueryClient();

  const invalidateVerify = () => {
    getPerformerBulkVerifyCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
  };

  const invalidateResult = () => {
    getPerformerImportResultCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    void queryClient.invalidateQueries({predicate: query => isPerformerDetailQueryKey(query.queryKey)});
  };

  return {invalidateVerify, invalidateResult};
};

/**
 * Stages a `[PerformerData]` JSON file for verify and apply. The server validates the body, so the file's
 * text is sent as is.
 */
export const usePerformerBulkUploadMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {invalidateVerify} = useInvalidatePerformerImport();

  const mutationFn = async ({json}: {json: string}) => {
    return await apiPost('/admin/performer/bulk/upload', json, JSON_UPLOAD_CONFIG);
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates. The server
    // computes the diff separately, so there is no local data to apply.
    onSuccess: invalidateVerify,
  });
};

/** Stages a raw Sched speaker export (JSON) for verify and apply. */
export const usePerformerBulkSchedUploadMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {invalidateVerify} = useInvalidatePerformerImport();

  const mutationFn = async ({json}: {json: string}) => {
    return await apiPost('/admin/performer/bulk/sched/upload', json, JSON_UPLOAD_CONFIG);
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: invalidateVerify,
  });
};

/** Has the server pull the speakers from the Sched API itself and stage them for verify and apply. */
export const usePerformerBulkSchedFetchMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {invalidateVerify} = useInvalidatePerformerImport();

  const mutationFn = async () => {
    return await apiPost('/admin/performer/bulk/sched/fetch');
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: invalidateVerify,
  });
};

/**
 * Applies the staged bulk performer import. Only values that differ from the server's defaults are sent:
 * merge, no deletes, update existing performers, link events.
 */
export const usePerformerBulkApplyMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {invalidateVerify, invalidateResult} = useInvalidatePerformerImport();

  const mutationFn = async ({
    overwrite = false,
    processDeletes = false,
    processUpdates = true,
    linkEvents = true,
  }: BulkPerformerApplyQuery) => {
    const params: BulkPerformerApplyQuery = {
      ...(overwrite && {overwrite: true}),
      ...(processDeletes && {processDeletes: true}),
      ...(!processUpdates && {processUpdates: false}),
      ...(!linkEvents && {linkEvents: false}),
    };
    return await apiPost('/admin/performer/bulk/apply', undefined, {params});
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates. An import can
    // create, edit and delete any performer and link events, which cannot be reconstructed client-side.
    onSuccess: () => {
      invalidateVerify();
      invalidateResult();
    },
  });
};

/**
 * Stages the performer link spreadsheet (.xlsx). The server decodes the body as JSON `Data`, so it must
 * be a JSON string of the file's base64, not raw bytes.
 */
export const usePerformerLinkUploadMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async ({base64}: {base64: string}) => {
    return await apiPost('/admin/performer/link/upload', JSON.stringify(base64), JSON_UPLOAD_CONFIG);
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: () => {
      getPerformerLinkVerifyCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

/**
 * Applies the staged link spreadsheet: replaces every non-manual official performer-event link. Manual
 * links are kept.
 */
export const usePerformerLinkApplyMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();
  const {invalidateResult} = useInvalidatePerformerImport();

  const mutationFn = async () => {
    return await apiPost('/admin/performer/link/apply');
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates. The server
    // rewrites the links wholesale, so the performer and event caches are refetched.
    onSuccess: () => {
      getPerformerLinkVerifyCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
      invalidateResult();
    },
  });
};
