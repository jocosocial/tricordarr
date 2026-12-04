import React, {useCallback} from 'react';
import {Alert} from 'react-native';

import {BaseFABGroup} from '#src/Components/Buttons/FloatingActionButtons/BaseFABGroup';
import {FabGroupAction} from '#src/Components/Buttons/FloatingActionButtons/FABGroupAction';
import type {CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';
import {AppIcons} from '#src/Enums/Icons';
import {CommunitySupportReportStatusHelpers} from '#src/Helpers/Enums/CommunitySupportHelpers';
import {useCommunitySupportCacheReducer} from '#src/Hooks/CommunitySupport/useCommunitySupportCacheReducer';
import {createLogger} from '#src/Libraries/Logger';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useCommunitySupportStatusMutation} from '#src/Queries/CommunitySupport/CommunitySupportMutations';
import type {CommunitySupportReportData} from '#src/Structs/ControllerStructs';

const logger = createLogger('CommunitySupportStatusFAB.tsx');

interface CommunitySupportStatusFABProps {
  report: CommunitySupportReportData;
}

/**
 * Speed dial for changing a report's status, offering every status except the current one.
 * Picking one asks whether to add a note: Yes opens the status form with that status selected,
 * No changes the status straight away.
 */
export const CommunitySupportStatusFAB = ({report}: CommunitySupportStatusFABProps) => {
  const navigation = useCommonStack();
  const statusMutation = useCommunitySupportStatusMutation();
  const {updateReport} = useCommunitySupportCacheReducer();
  const reportID = report.id;

  /**
   * Changes the status without a note and patches the caches from the response. A failure has already
   * raised the error snackbar via useTokenAuthMutation, so it is only logged here.
   */
  const changeStatus = useCallback(
    async (status: CommunitySupportReportStatus) => {
      try {
        const response = await statusMutation.mutateAsync({reportID, statusData: {status}});
        updateReport(response.data, report);
      } catch (error) {
        logger.error('Community Support status change failed.', error);
      }
    },
    [statusMutation, reportID, updateReport, report],
  );

  /**
   * Asks whether to add a note to the status change, then runs it the chosen way.
   */
  const onSelectStatus = useCallback(
    (status: CommunitySupportReportStatus) => {
      // The speed dial has no disabled state, so a second tap during the request is ignored here.
      if (statusMutation.isPending) {
        return;
      }
      Alert.alert(
        'Add a Note?',
        `Do you want to add a note when changing the status to ${CommunitySupportReportStatusHelpers.getLabel(status)}?`,
        [
          {text: 'Cancel', style: 'cancel'},
          {
            text: 'No',
            onPress: () => {
              void changeStatus(status);
            },
          },
          {
            text: 'Yes',
            onPress: () =>
              navigation.push(CommonStackComponents.communitySupportReportStatusScreen, {reportID, status}),
          },
        ],
      );
    },
    [statusMutation.isPending, changeStatus, navigation, reportID],
  );

  // FabGroupAction calls hooks, so it must run in the render body, not inside useMemo. The count is
  // stable: every status but the current one.
  const actions = CommunitySupportReportStatusHelpers.all
    .filter(status => status !== report.status)
    .map(status =>
      FabGroupAction({
        icon: AppIcons.communitySupportReport,
        label: CommunitySupportReportStatusHelpers.getLabel(status),
        onPress: () => onSelectStatus(status),
        testID: `communitySupportStatus-${status}-fab`,
      }),
    );

  return (
    <BaseFABGroup
      actions={actions}
      openLabel={'Status'}
      icon={AppIcons.communitySupportReport}
      testID={'communitySupportStatus-fab'}
    />
  );
};
