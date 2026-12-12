import React, {useCallback} from 'react';
import {Menu} from 'react-native-paper';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {MenuAnchor} from '#src/Components/Menus/MenuAnchor';
import {useDownloadSheet} from '#src/Context/Contexts/DownloadSheetContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {DailyReportStatus} from '#src/Enums/DailyReportStatus';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {alertDeleteDailyReport, alertRegenerateDailyReport} from '#src/Libraries/Alerts/AdminAlerts';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {
  useDailyReportDeleteMutation,
  useDailyReportHtmlMutation,
  useDailyReportRegenerateMutation,
  useDailyReportUpdateMutation,
} from '#src/Queries/Admin/DailyReportMutations';
import type {DailyReportData} from '#src/Structs/DailyReportStructs';

interface DailyReportActionsMenuProps {
  report: DailyReportData;
}

/**
 * Three-dots menu for one daily report. A draft can be edited, regenerated, finalized or deleted; a final report can
 * only be reopened. Either can be exported as HTML.
 */
export const DailyReportActionsMenu = ({report}: DailyReportActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const navigation = useCommonStack();
  const {openDownloadSheet} = useDownloadSheet();
  const {setSnackbarPayload, snackbarTry} = useSnackbar();
  const updateMutation = useDailyReportUpdateMutation();
  const regenerateMutation = useDailyReportRegenerateMutation();
  const deleteMutation = useDailyReportDeleteMutation();
  const htmlMutation = useDailyReportHtmlMutation();
  const isDraft = report.status === DailyReportStatus.draft;

  /**
   * Closes the menu, fetches the HTML export, then presents the download sheet. Awaits mutateAsync rather than
   * passing onSuccess to mutate(): closing the menu unmounts this item, and TanStack drops a mutate() call's
   * callbacks once its component unmounts.
   */
  const handleShare = useCallback(async () => {
    closeMenu();
    let html: string;
    try {
      html = await htmlMutation.mutateAsync(report.id);
    } catch {
      // useTokenAuthMutation already shows the error.
      return;
    }
    openDownloadSheet({
      title: 'Daily Report',
      baseName: `daily-report-${report.title}`.replace(/[^\w-]+/g, '-').toLowerCase(),
      mimeType: 'text/html',
      contents: html,
    });
  }, [closeMenu, htmlMutation, openDownloadSheet, report.id, report.title]);

  /**
   * Marks the report final, or reopens it for editing.
   */
  const handleSetStatus = useCallback(
    (status: DailyReportStatus) => {
      updateMutation.mutate({reportID: report.id, data: {status}}, {onSettled: closeMenu});
    },
    [closeMenu, report.id, updateMutation],
  );

  return (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={<MenuAnchor title={'Actions'} onPress={openMenu} />}>
      <Menu.Item
        title={'Share HTML'}
        leadingIcon={AppIcons.share}
        onPress={snackbarTry(handleShare)}
        disabled={htmlMutation.isPending}
      />
      {isDraft && (
        <>
          <Menu.Item
            title={'Edit Title and Period'}
            leadingIcon={AppIcons.edit}
            onPress={() =>
              navigation.push(CommonStackComponents.adminDailyReportDetailsEditScreen, {reportID: report.id})
            }
          />
          <Menu.Item
            title={'Regenerate Drafted Sections'}
            leadingIcon={AppIcons.reload}
            disabled={regenerateMutation.isPending}
            onPress={() =>
              alertRegenerateDailyReport(() => regenerateMutation.mutate(report.id, {onSettled: closeMenu}), closeMenu)
            }
          />
          <Menu.Item
            title={'Mark Final'}
            leadingIcon={AppIcons.check}
            disabled={updateMutation.isPending}
            onPress={() => handleSetStatus(DailyReportStatus.final)}
          />
          <Menu.Item
            title={'Delete'}
            leadingIcon={AppIcons.delete}
            disabled={deleteMutation.isPending}
            onPress={() =>
              alertDeleteDailyReport(
                () =>
                  deleteMutation.mutate(report.id, {
                    onSuccess: () => {
                      setSnackbarPayload({message: 'Daily report deleted.', messageType: 'success'});
                      navigation.goBack();
                    },
                    onSettled: closeMenu,
                  }),
                closeMenu,
              )
            }
          />
        </>
      )}
      {!isDraft && (
        <Menu.Item
          title={'Reopen for Editing'}
          leadingIcon={AppIcons.edit}
          disabled={updateMutation.isPending}
          onPress={() => handleSetStatus(DailyReportStatus.draft)}
        />
      )}
      <Menu.Item
        title={'Help'}
        leadingIcon={AppIcons.help}
        onPress={() => navigation.push(CommonStackComponents.adminDailyReportsHelpScreen)}
      />
    </AppMenu>
  );
};
