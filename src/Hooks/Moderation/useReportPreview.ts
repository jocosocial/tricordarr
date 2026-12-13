import {skipToken, useQuery, useQueryClient} from '@tanstack/react-query';
import {useCallback} from 'react';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import type {ReportContentType} from '#src/Enums/ReportContentType';
import type {ReportContent} from '#src/Libraries/Moderation/ReportContent';
import {REPORT_PREVIEW_ENDPOINT} from '#src/Queries/Moderation/ModerationCacheKeys';

/** Builds the client-only cache key holding the preview of one piece of content being reported. */
const useReportPreviewKey = (contentType: ReportContentType, contentID: string | number) => {
  const {queryKeyExtraData} = useSwiftarrQueryClient();
  return [REPORT_PREVIEW_ENDPOINT, {contentType, contentID: String(contentID)}, ...queryKeyExtraData];
};

/**
 * The preview of the content being reported, seeded by whoever opened the report screen. Undefined when the screen
 * was opened without one, such as from a link, in which case the report goes ahead without a preview.
 */
export const useReportPreview = (
  contentType: ReportContentType,
  contentID: string | number,
): ReportContent | undefined => {
  const queryKey = useReportPreviewKey(contentType, contentID);
  const {data} = useQuery<ReportContent>({queryKey, queryFn: skipToken, staleTime: Infinity});
  return data;
};

/**
 * Returns a function that seeds the preview of the content about to be reported, which the report screen reads
 * through `useReportPreview`. Call it before navigating to the report screen with the same type and ID.
 */
export const useSeedReportPreview = () => {
  const queryClient = useQueryClient();
  const {queryKeyExtraData} = useSwiftarrQueryClient();
  return useCallback(
    (contentType: ReportContentType, contentID: string | number, content: ReportContent) => {
      queryClient.setQueryData<ReportContent>(
        [REPORT_PREVIEW_ENDPOINT, {contentType, contentID: String(contentID)}, ...queryKeyExtraData],
        content,
      );
    },
    [queryClient, queryKeyExtraData],
  );
};
