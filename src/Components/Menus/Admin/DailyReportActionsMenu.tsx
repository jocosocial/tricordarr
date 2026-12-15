import React, {useCallback} from 'react';
import {Menu} from 'react-native-paper';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {MenuAnchor} from '#src/Components/Menus/MenuAnchor';
import {useDownloadSheet} from '#src/Context/Contexts/DownloadSheetContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {DailyReportStatus} from '#src/Enums/DailyReportStatus';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {alertDeleteDailyReport, alertRegenerateDailyReport} from '#src/Libraries/Alerts/AdminAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {type DailyReportMenuItemKey, getDailyReportMenuItems} from '#src/Libraries/DailyReport';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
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
 * Three-dots menu for one daily report. Which entries it has, and their order, come from `getDailyReportMenuItems`.
 */
export const DailyReportActionsMenu = ({report}: DailyReportActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const {openDownloadSheet} = useDownloadSheet();
  const {setSnackbarPayload, snackbarTry} = useSnackbar();
  const updateMutation = useDailyReportUpdateMutation();
  const regenerateMutation = useDailyReportRegenerateMutation();
  const deleteMutation = useDailyReportDeleteMutation();
  const htmlMutation = useDailyReportHtmlMutation();
  // The writes all change the same report, so none may start while another is still on its way to the server.
  const isWriting = updateMutation.isPending || regenerateMutation.isPending || deleteMutation.isPending;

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

  /**
   * Builds the menu entry for a key.
   */
  const renderItem = (key: DailyReportMenuItemKey) => {
    switch (key) {
      case 'edit':
        return (
          <Menu.Item
            key={key}
            title={'Edit Title and Period'}
            leadingIcon={AppIcons.edit}
            disabled={isWriting}
            onPress={() => openPath(AppPaths.adminDailyReportDetailsEdit(report.id))}
          />
        );
      case 'regenerate':
        return (
          <Menu.Item
            key={key}
            title={'Regenerate Drafted Sections'}
            leadingIcon={AppIcons.reload}
            disabled={isWriting}
            onPress={() =>
              alertRegenerateDailyReport(() => regenerateMutation.mutate(report.id, {onSettled: closeMenu}), closeMenu)
            }
          />
        );
      case 'finalize':
        return (
          <Menu.Item
            key={key}
            title={'Mark Final'}
            leadingIcon={AppIcons.check}
            disabled={isWriting}
            onPress={() => handleSetStatus(DailyReportStatus.final)}
          />
        );
      case 'reopen':
        return (
          <Menu.Item
            key={key}
            title={'Reopen for Editing'}
            leadingIcon={AppIcons.edit}
            disabled={isWriting}
            onPress={() => handleSetStatus(DailyReportStatus.draft)}
          />
        );
      case 'delete':
        return (
          <Menu.Item
            key={key}
            title={'Delete'}
            leadingIcon={AppIcons.delete}
            disabled={isWriting}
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
        );
      case 'share':
        return (
          <Menu.Item
            key={key}
            title={'Share HTML'}
            leadingIcon={AppIcons.share}
            onPress={snackbarTry(handleShare)}
            disabled={htmlMutation.isPending}
          />
        );
      case 'help':
        return (
          <Menu.Item
            key={key}
            title={'Help'}
            leadingIcon={AppIcons.help}
            onPress={() => openPath(AppPaths.adminDailyReportsHelp())}
          />
        );
    }
  };

  return (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={<MenuAnchor title={'Actions'} onPress={openMenu} />}>
      {getDailyReportMenuItems(report.status).map(renderItem)}
    </AppMenu>
  );
};
