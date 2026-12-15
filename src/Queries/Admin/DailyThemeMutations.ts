import {useQueryClient} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {getDailyThemeScheduleDifferenceCacheKeys} from '#src/Queries/Admin/AdminCacheKeys';
import {getDailyThemeCacheKeys} from '#src/Queries/Alert/NotificationCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import type {DailyThemeUploadData} from '#src/Structs/AdminControllerStructs';
import type {DailyThemeScheduleApplyQuery} from '#src/Structs/QueryStructs';

export const useCreateDailyThemeMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async (data: DailyThemeUploadData) => {
    return await apiPost('/admin/dailytheme/create', data);
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: () => {
      getDailyThemeCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

interface EditDailyThemeProps {
  themeID: string;
  data: DailyThemeUploadData;
}

export const useEditDailyThemeMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async ({themeID, data}: EditDailyThemeProps) => {
    return await apiPost(`/admin/dailytheme/${themeID}/edit`, data);
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: () => {
      getDailyThemeCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

export const useDeleteDailyThemeMutation = () => {
  const {apiDelete} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async (themeID: string) => {
    return await apiDelete(`/admin/dailytheme/${themeID}`);
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates.
    onSuccess: () => {
      getDailyThemeCacheKeys().forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};

/**
 * Applies the schedule's theme days to the daily themes. The server recomputes the difference itself, so
 * the flags and offset must match what the admin previewed.
 */
export const useDailyThemeScheduleApplyMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const queryClient = useQueryClient();

  const mutationFn = async ({skipNew, skipDiff, skipDelete, cruiseDayOffset}: DailyThemeScheduleApplyQuery) => {
    const params: DailyThemeScheduleApplyQuery = {
      ...(skipNew && {skipNew: true}),
      ...(skipDiff && {skipDiff: true}),
      ...(skipDelete && {skipDelete: true}),
      ...(cruiseDayOffset && {cruiseDayOffset}),
    };
    return await apiPost('/admin/dailytheme/schedule/apply', undefined, {params});
  };

  return useTokenAuthMutation(mutationFn, {
    // Admin screens: exempt from the reducer pattern (rule 7.1), so success invalidates. The server
    // applies a diff it computed itself, with no changed rows returned, so there is nothing to reduce.
    onSuccess: () => {
      getDailyThemeCacheKeys()
        .concat(getDailyThemeScheduleDifferenceCacheKeys())
        .forEach(key => queryClient.invalidateQueries({queryKey: key}));
    },
  });
};
