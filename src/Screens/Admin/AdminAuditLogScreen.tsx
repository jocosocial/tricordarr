import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {AppFlashList} from '#src/Components/Lists/AppFlashList';
import {EndResultsFooter} from '#src/Components/Lists/Footers/EndResultsFooter';
import {LoadingNextFooter} from '#src/Components/Lists/Footers/LoadingNextFooter';
import {NoResultsFooter} from '#src/Components/Lists/Footers/NoResultsFooter';
import {AuditLogListItem} from '#src/Components/Lists/Items/Admin/AuditLogListItem';
import {AuditLogFilterMenu} from '#src/Components/Menus/Admin/AuditLogFilterMenu';
import {AppView} from '#src/Components/Views/AppView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import type {AuditEventType} from '#src/Enums/AuditEventType';
import {AppIcons} from '#src/Enums/Icons';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useAuditLogQuery} from '#src/Queries/Admin/AuditLogQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {AuditLogEntryData} from '#src/Structs/AdminControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.adminAuditLogScreen>;

/**
 * TwitarrTeam view of the server audit log (settings, role and access level changes, auto-quarantines), newest first.
 */
export const AdminAuditLogScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminAuditLogScreenInner {...props} />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminAuditLogScreenInner = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const [eventType, setEventType] = useState<AuditEventType | undefined>(undefined);
  const queryParams = useMemo(() => (eventType ? {type: [eventType]} : {}), [eventType]);
  const {data, refetch, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage} = useAuditLogQuery(queryParams);
  const {refreshing, setRefreshing, onRefresh} = useRefresh({refresh: refetch});
  const {handleLoadNext} = usePagination({fetchNextPage, hasNextPage, isFetchingNextPage, setRefreshing});

  const entries = useMemo(() => data?.pages.flatMap(page => page.items) ?? [], [data]);

  const getNavButtons = useCallback(
    () => (
      <View>
        <MaterialHeaderButtons>
          <AuditLogFilterMenu eventType={eventType} onEventTypeChange={setEventType} />
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.adminAuditLogHelp())} />
        </MaterialHeaderButtons>
      </View>
    ),
    [eventType, openPath],
  );

  useEffect(() => {
    navigation.setOptions({headerRight: getNavButtons});
  }, [getNavButtons, navigation]);

  const renderItem = useCallback(({item}: {item: AuditLogEntryData}) => <AuditLogListItem entry={item} />, []);

  const keyExtractor = useCallback((item: AuditLogEntryData) => item.id, []);

  const renderListFooter = useCallback(() => {
    if (isFetchingNextPage) {
      return <LoadingNextFooter />;
    }
    if (entries.length === 0) {
      return <NoResultsFooter text={eventType ? 'No matching entries' : 'No audit log entries'} />;
    }
    if (!hasNextPage) {
      return <EndResultsFooter />;
    }
    return <View />;
  }, [entries.length, eventType, hasNextPage, isFetchingNextPage]);

  // The list is keyed on the filter so a filter change remounts it at the top instead of keeping the old scroll offset.
  return (
    <AppView>
      <View style={commonStyles.flex}>
        {isLoading ? (
          <LoadingView />
        ) : (
          <AppFlashList<AuditLogEntryData>
            key={eventType ?? 'all'}
            data={entries}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            handleLoadNext={handleLoadNext}
            refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            renderListFooter={renderListFooter}
            scrollButtonRaised={true}
          />
        )}
      </View>
    </AppView>
  );
};
