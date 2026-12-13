import {skipToken, useQuery} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import type {ReportContentType} from '#src/Enums/ReportContentType';
import type {ReportContent} from '#src/Libraries/Moderation/ReportContent';
import {getReportPreviewQueryKey} from '#src/Queries/Moderation/ModerationCacheKeys';

/**
 * The preview of the content being reported, put there by `useModerationCacheReducer().primeReportPreview`.
 * Undefined when the screen was opened without one, such as from a link, in which case the report goes ahead
 * without a preview.
 */
export const useReportPreview = (
  contentType: ReportContentType,
  contentID: string | number,
): ReportContent | undefined => {
  const {queryKeyExtraData} = useSwiftarrQueryClient();
  const {data} = useQuery<ReportContent>({
    queryKey: getReportPreviewQueryKey(contentType, contentID, queryKeyExtraData),
    queryFn: skipToken,
    staleTime: Infinity,
  });
  return data;
};
