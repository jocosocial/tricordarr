import type {FlashListRef} from '@shopify/flash-list';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {View} from 'react-native';
import {Divider, Searchbar} from 'react-native-paper';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {AppFlashList} from '#src/Components/Lists/AppFlashList';
import {NotificationLogListItem} from '#src/Components/Lists/Items/Settings/NotificationLogListItem';
import {NotificationLogActionsMenu} from '#src/Components/Menus/Settings/NotificationLogActionsMenu';
import {
  NotificationLogFilterMenu,
  type NotificationLogTimeFilter,
} from '#src/Components/Menus/Settings/NotificationLogFilterMenu';
import {HelperText} from '#src/Components/Text/HelperText';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {useDownloadSheet} from '#src/Context/Contexts/DownloadSheetContext';
import {useFeature} from '#src/Context/Contexts/FeatureContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useKeyboardSubmit} from '#src/Hooks/Keyboard/useKeyboardSubmit';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {alertClearNotificationLog} from '#src/Libraries/Alerts/SettingsAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {
  clearNotificationLog,
  getNotificationLogClearedAt,
  getNotificationLogEntries,
  subscribeToNotificationLog,
} from '#src/Libraries/NotificationLog';
import {
  getCoverageStart,
  mergeNotificationLog,
  type NotificationLogItem,
  type NotificationLogStatusFilter,
} from '#src/Libraries/NotificationLog/merging';
import type {NotificationLogEntry} from '#src/Libraries/NotificationLog/types';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useNotificationLogQuery} from '#src/Queries/Alert/NotificationQueries';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {NotificationTypeData} from '#src/Structs/SocketStructs';

const TIME_FILTER_MS: Record<Exclude<NotificationLogTimeFilter, 'all'>, number> = {
  '1h': 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
};

const getExportBaseName = () => `tricordarr-notifications-filtered-${Math.floor(Date.now() / 1000)}`;

interface NotificationLogSearchHeaderProps {
  onSearch: (query: string) => void;
}

/**
 * Owns its own input state so typing never re-renders NotificationLogScreen (and, in turn,
 * never changes the identity of the FlashList header component — which would remount the
 * input and drop characters on every keystroke). Only reports the query up to the parent on
 * submit. Mirrors LogSearchHeader in LogViewerScreen.tsx.
 */
const NotificationLogSearchHeader = ({onSearch}: NotificationLogSearchHeaderProps) => {
  const [text, setText] = useState('');

  const handleSubmit = () => onSearch(text.trim());
  const keyboardSubmitProps = useKeyboardSubmit(handleSubmit);
  const handleClear = () => {
    setText('');
    onSearch('');
  };

  return (
    <PaddedContentView padTop={true}>
      <Searchbar
        testID={'notificationLog-search'}
        placeholder={'Search notification log'}
        value={text}
        onChangeText={setText}
        onIconPress={handleSubmit}
        onSubmitEditing={handleSubmit}
        onClearIconPress={handleClear}
        {...keyboardSubmitProps}
      />
    </PaddedContentView>
  );
};

/**
 * Displays the notification log: every event received on this device's notification socket,
 * regardless of whether it produced a push notification, merged with the server's own log of
 * what it sent the signed-in user. Rows the server logged but this device never received are
 * marked missed, and rows the device received that the server has no record of are marked too.
 * See src/Libraries/NotificationLog for how local entries are recorded on each platform. If the
 * server log is unavailable (feature off, request failed) only the local log
 * shows, unmarked.
 */
export const NotificationLogScreen = () => (
  <PreRegistrationScreen helpPath={AppPaths.notificationLogHelp()}>
    <NotificationLogScreenInner />
  </PreRegistrationScreen>
);

/** The log itself, which only mounts out of pre-registration: nothing records or serves events during it. */
const NotificationLogScreenInner = () => {
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const flashListRef = useRef<FlashListRef<NotificationLogItem>>(null);
  const {currentAccount} = useSession();
  const {getIsDisabled} = useFeature();
  const {commonStyles} = useStyles();
  const {openDownloadSheet} = useDownloadSheet();
  const {setSnackbarPayload} = useSnackbar();
  const [entries, setEntries] = useState<NotificationLogEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string | undefined>(undefined);
  const [timeFilter, setTimeFilter] = useState<NotificationLogTimeFilter>('all');
  const [statusFilter, setStatusFilter] = useState<NotificationLogStatusFilter | undefined>(undefined);
  const [clearedAt, setClearedAt] = useState<number | undefined>(undefined);
  const [isClearing, setIsClearing] = useState(false);

  const serverLogEnabled = !getIsDisabled(SwiftarrFeature.notificationLog);
  const {
    data: serverData,
    refetch: refetchServer,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isError: isServerError,
    isFetching: isServerFetching,
    dataUpdatedAt: serverLoadedAt,
  } = useNotificationLogQuery(serverLogEnabled);

  const loadLocal = useCallback(async () => {
    const [localEntries, cleared] = await Promise.all([getNotificationLogEntries(), getNotificationLogClearedAt()]);
    setEntries(localEntries);
    setClearedAt(cleared);
  }, []);

  const refresh = useCallback(async () => {
    await Promise.all([loadLocal(), serverLogEnabled ? refetchServer() : Promise.resolve()]);
  }, [loadLocal, refetchServer, serverLogEnabled]);

  const {refreshing, onRefresh} = useRefresh({refresh});
  const {handleLoadNext} = usePagination({fetchNextPage, hasNextPage, isFetchingNextPage});

  useEffect(() => {
    void loadLocal();
  }, [loadLocal]);

  // A live event also changes the server log, so refetch it: otherwise the new local row would look unknown to the
  // server until the next refresh.
  useEffect(() => {
    return subscribeToNotificationLog(() => {
      void loadLocal();
      if (serverLogEnabled) {
        void refetchServer();
      }
    });
  }, [loadLocal, refetchServer, serverLogEnabled]);

  const serverItems = useMemo(() => serverData?.pages.flatMap(page => page.items) ?? [], [serverData]);
  const currentAccountID = currentAccount?.accountID;

  // Keep loading server pages until they reach back to where this device started recording, so every missed event in
  // that span is found without the user scrolling.
  const oldestServerLoaded = serverItems.length > 0 ? serverItems[serverItems.length - 1]?.createdAt : undefined;
  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage || isServerFetching || isServerError || oldestServerLoaded === undefined) {
      return;
    }
    const coverageStart = getCoverageStart(entries, currentAccountID, clearedAt, Date.now());
    if (coverageStart !== undefined && new Date(oldestServerLoaded).getTime() > coverageStart) {
      void fetchNextPage();
    }
  }, [
    hasNextPage,
    isFetchingNextPage,
    isServerFetching,
    isServerError,
    oldestServerLoaded,
    entries,
    currentAccountID,
    clearedAt,
    fetchNextPage,
  ]);

  const mergedItems = useMemo(
    () =>
      mergeNotificationLog(entries, serverItems, {
        currentAccountID,
        clearedAt,
        serverLoadedAt: serverLoadedAt || undefined,
      }),
    [entries, serverItems, currentAccountID, clearedAt, serverLoadedAt],
  );

  const typeOptions = useMemo(() => {
    const types = new Set(mergedItems.map(item => item.type));
    return Array.from(types)
      .map(type => ({value: type, label: NotificationTypeData.getTitle(type)}))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [mergedItems]);

  const filteredEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const cutoff = timeFilter === 'all' ? undefined : Date.now() - TIME_FILTER_MS[timeFilter];

    return mergedItems.filter(item => {
      if (typeFilter !== undefined && item.type !== typeFilter) {
        return false;
      }
      if (statusFilter !== undefined && item.status !== statusFilter) {
        return false;
      }
      if (cutoff !== undefined && item.timestamp.getTime() < cutoff) {
        return false;
      }
      if (
        query &&
        !item.info.toLowerCase().includes(query) &&
        !item.type.toLowerCase().includes(query) &&
        !item.contentID.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [mergedItems, searchQuery, typeFilter, timeFilter, statusFilter]);

  const handleSaveFiltered = useCallback(() => {
    if (filteredEntries.length === 0) {
      setSnackbarPayload({message: 'No notification log entries to save.', messageType: 'info'});
      return;
    }
    openDownloadSheet({
      title: 'Save Visible Notification Events',
      baseName: getExportBaseName(),
      mimeType: 'text/plain',
      contents: filteredEntries.map(item => item.local?.raw ?? JSON.stringify(item.server)).join('\n'),
    });
  }, [filteredEntries, openDownloadSheet, setSnackbarPayload]);

  const handleClear = useCallback(() => {
    alertClearNotificationLog(async () => {
      try {
        setIsClearing(true);
        await clearNotificationLog();
        await loadLocal();
        setSnackbarPayload({message: 'Notification log cleared.', messageType: 'success'});
      } catch {
        setSnackbarPayload({message: 'Could not clear the notification log. Please try again.', messageType: 'error'});
      } finally {
        setIsClearing(false);
      }
    });
  }, [loadLocal, setSnackbarPayload]);

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <NotificationLogFilterMenu
            typeFilter={typeFilter}
            setTypeFilter={setTypeFilter}
            timeFilter={timeFilter}
            setTimeFilter={setTimeFilter}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            typeOptions={typeOptions}
          />
          <NotificationLogActionsMenu
            onSave={handleSaveFiltered}
            onClear={handleClear}
            isClearing={isClearing}
            onHelp={() => openPath(AppPaths.notificationLogHelp())}
          />
        </MaterialHeaderButtons>
      </View>
    );
  }, [typeFilter, timeFilter, statusFilter, typeOptions, handleSaveFiltered, handleClear, isClearing, openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  const listHeader = useCallback(() => <NotificationLogSearchHeader onSearch={handleSearch} />, [handleSearch]);

  const renderItem = ({item}: {item: NotificationLogItem}) => <NotificationLogListItem item={item} />;
  const keyExtractor = (item: NotificationLogItem) => item.key;
  const itemSeparator = () => <Divider bold={true} />;

  return (
    <AppView>
      {serverLogEnabled && isServerError && (
        // Not a PaddedContentView: that one grows, and would push the list halfway down the screen.
        <View style={commonStyles.paddingSmall}>
          <HelperText type={'info'} visible={true}>
            The server's notification log could not be loaded. Showing this device's log only.
          </HelperText>
        </View>
      )}
      <AppFlashList<NotificationLogItem>
        ref={flashListRef}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        handleLoadNext={handleLoadNext}
        data={filteredEntries}
        renderListHeader={listHeader}
        renderItemSeparator={itemSeparator}
        refreshControl={<AppRefreshControl onRefresh={onRefresh} refreshing={refreshing} />}
      />
    </AppView>
  );
};
