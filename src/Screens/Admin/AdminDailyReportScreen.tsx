import type {StackScreenProps} from '@react-navigation/stack';
import React, {useEffect, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {DailyReportStatusBadge} from '#src/Components/Badges/DailyReportStatusBadge';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {DailyReportActionsMenu} from '#src/Components/Menus/Admin/DailyReportActionsMenu';
import {DailyReportSectionView} from '#src/Components/Views/Admin/DailyReportSectionView';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ErrorView} from '#src/Components/Views/Static/ErrorView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {DailyReportStatus} from '#src/Enums/DailyReportStatus';
import {AppIcons} from '#src/Enums/Icons';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {
  DAILY_REPORT_SECTIONS,
  formatDailyReportLogTime,
  formatDailyReportPeriod,
  getDailyReportSectionText,
  type ShipTimeZoneAtTime,
} from '#src/Libraries/DailyReport';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useDailyReportQuery} from '#src/Queries/Admin/DailyReportQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {DailyReportLogLine} from '#src/Structs/DailyReportStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.adminDailyReportScreen>;

/**
 * TwitarrTeam view of one daily report: its details, its text sections, and the log appendices.
 */
export const AdminDailyReportScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminDailyReportScreenInner {...props} />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminDailyReportScreenInner = ({navigation, route}: Props) => {
  const openPath = useOpenPath();
  const {reportID} = route.params;
  const {commonStyles} = useStyles();
  const {data: report, refetch, isLoading} = useDailyReportQuery(reportID);
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const {tzAtTime} = useTimeZone();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        reportHeader: {
          ...commonStyles.surfaceVariant,
          ...commonStyles.flexRow,
          ...commonStyles.alignItemsCenter,
          ...commonStyles.justifySpaceBetween,
          ...commonStyles.paddingRightSmall,
        },
      }),
    [commonStyles],
  );

  useEffect(() => {
    navigation.setOptions({
      headerRight: report
        ? () => (
            <View>
              <MaterialHeaderButtons>
                <DailyReportActionsMenu report={report} />
              </MaterialHeaderButtons>
            </View>
          )
        : undefined,
    });
  }, [navigation, report]);

  if (isLoading) {
    return (
      <AppView>
        <LoadingView refreshing={refreshing} onRefresh={onRefresh} />
      </AppView>
    );
  }

  if (!report) {
    return (
      <ErrorView
        refreshing={refreshing}
        onRefresh={onRefresh}
        onRetry={onRefresh}
        message={'This daily report could not be loaded. It may have been deleted.'}
      />
    );
  }

  const isDraft = report.status === DailyReportStatus.draft;

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        overScroll={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <ListSection>
          <View style={styles.reportHeader}>
            <ListSubheader>Report</ListSubheader>
            <DailyReportStatusBadge status={report.status} />
          </View>
          <DataFieldListItem icon={AppIcons.description} title={'Title'} description={report.title} />
          <DataFieldListItem
            icon={AppIcons.time}
            title={'Reporting Period'}
            description={formatDailyReportPeriod(report.windowStart, report.windowEnd, tzAtTime)}
          />
          <DataFieldListItem icon={AppIcons.user} title={'Drafted By'} description={`@${report.author.username}`} />
          {report.lastEditor && (
            <DataFieldListItem
              icon={AppIcons.edituser}
              title={'Last Edited By'}
              description={`@${report.lastEditor.username}`}
            />
          )}
          {!isDraft && (
            <DataFieldListItem
              icon={AppIcons.locked}
              title={'Locked'}
              description={'This report is final. Reopen it from Actions to make changes.'}
            />
          )}
        </ListSection>
        {DAILY_REPORT_SECTIONS.map(section => (
          <DailyReportSectionView
            key={section.key}
            section={section}
            text={getDailyReportSectionText(report, section.key)}
            editable={isDraft}
            onPress={() => openPath(AppPaths.adminDailyReportSectionEdit(report.id, section.key))}
          />
        ))}
        <ListSection>
          <ListSubheader>Appendix: Moderation Log</ListSubheader>
          <LogLinesView
            lines={report.stats.moderationLog}
            icon={AppIcons.moderator}
            emptyText={'No moderator actions.'}
            tzAtTime={tzAtTime}
          />
          <ListSubheader>Appendix: Settings and Administrative Events</ListSubheader>
          <LogLinesView
            lines={report.stats.adminEvents}
            icon={AppIcons.settings}
            emptyText={'None.'}
            tzAtTime={tzAtTime}
          />
        </ListSection>
      </ScrollingContentView>
    </AppView>
  );
};

interface LogLinesViewProps {
  lines: DailyReportLogLine[];
  icon: string;
  emptyText: string;
  tzAtTime: ShipTimeZoneAtTime;
}

/**
 * An appendix log, one row per entry: when and by whom, then what happened. Shows a note when there are none.
 */
const LogLinesView = ({lines, icon, emptyText, tzAtTime}: LogLinesViewProps) => {
  if (lines.length === 0) {
    return <DataFieldListItem description={emptyText} />;
  }
  return (
    <>
      {lines.map((line, index) => (
        <DataFieldListItem
          key={`${line.timestamp}-${index}`}
          icon={icon}
          title={`${formatDailyReportLogTime(line.timestamp, tzAtTime)} · ${line.who ?? 'System'}`}
          description={`${line.what}: ${line.subject}${line.detail ? `\n${line.detail}` : ''}`}
        />
      ))}
    </>
  );
};
