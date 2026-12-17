import FastImage from '@d11/react-native-fast-image';
import type {StackScreenProps} from '@react-navigation/stack';
import {useQueryClient} from '@tanstack/react-query';
import React, {useCallback, useEffect, useMemo, useState} from 'react';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {SwitchRow} from '#src/Components/Forms/Fields/SwitchRow';
import {FormSection} from '#src/Components/Forms/FormSection';
import {QuerySettingsForm} from '#src/Components/Forms/Settings/QuerySettingsForm';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useOutboxCounts, useOutboxSessionID, usePendingContentEnabled} from '#src/Hooks/Outbox/useOutbox';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {alertDisablePendingContent} from '#src/Libraries/Alerts/OutboxAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {createLogger} from '#src/Libraries/Logger';
import {OutboxStore} from '#src/Libraries/Outbox/OutboxStore';
import type {
  SettingsStackParamList,
  SettingsStackScreenComponents,
} from '#src/Navigation/Stacks/Settings/SettingsStackComponents';
import {useHealthQuery} from '#src/Queries/Client/ClientQueries';
import type {QuerySettingsFormValues} from '#src/Types/FormValues';

const logger = createLogger('QuerySettingsScreen.tsx');

export type Props = StackScreenProps<SettingsStackParamList, typeof SettingsStackScreenComponents.querySettingsScreen>;

const generateNewCacheBuster = () => new Date().toString();

export const QuerySettingsScreen = () => {
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const queryClient = useQueryClient();
  const {appConfig, updateAppConfig} = useConfig();
  const {setSnackbarPayload} = useSnackbar();
  const {errorCount, setErrorCount} = useSwiftarrQueryClient();
  const {refetch: refetchHealth, isFetching: isFetchingHealth} = useHealthQuery({
    enabled: false,
  });
  const pendingContentEnabled = usePendingContentEnabled();
  const sessionID = useOutboxSessionID();
  const {pending: pendingCount} = useOutboxCounts();
  const [oldestCacheItem, setOldestCacheItem] = useState<Date>();
  const [isClearingImageCache, setIsClearingImageCache] = useState(false);

  const bustQueryCache = () => {
    logger.debug('Busting query cache.');
    updateAppConfig({
      apiClientConfig: {
        cacheBuster: generateNewCacheBuster(),
      },
    });
    queryClient.getQueryCache().clear();
    refreshCacheStats();
  };

  const clearImageCache = async () => {
    logger.debug('Clearing image cache.');
    try {
      setIsClearingImageCache(true);
      await FastImage.clearMemoryCache();
      await FastImage.clearDiskCache();
      setSnackbarPayload({message: 'Image cache cleared.', messageType: 'success'});
    } catch (error) {
      setSnackbarPayload({message: `Could not clear image cache: ${error}`, messageType: 'error'});
    } finally {
      setIsClearingImageCache(false);
    }
  };

  /**
   * Turns pending content on or off. Turning it off discards whatever is waiting to be sent (drafts are
   * kept), after asking when there is something to lose.
   */
  const onPendingContentChange = (value: boolean) => {
    if (value) {
      updateAppConfig({userPreferences: {enablePendingContent: true}});
      return;
    }
    const turnOff = () => {
      updateAppConfig({userPreferences: {enablePendingContent: false}});
      if (sessionID) {
        void OutboxStore.removePending(sessionID);
      }
    };
    if (pendingCount > 0) {
      alertDisablePendingContent(pendingCount, turnOff);
    } else {
      turnOff();
    }
  };

  const triggerDisruption = () => {
    setErrorCount(appConfig.apiClientConfig.disruptionThreshold + 1);
  };

  const initialValues: QuerySettingsFormValues = {
    defaultPageSize: appConfig.apiClientConfig.defaultPageSize,
    cacheTimeDays: appConfig.apiClientConfig.cacheTime / 24 / 60 / 60 / 1000,
    retry: appConfig.apiClientConfig.retry,
    staleTimeMinutes: appConfig.apiClientConfig.staleTime / 60 / 1000,
    disruptionThreshold: appConfig.apiClientConfig.disruptionThreshold,
    imageStaleTimeDays: appConfig.apiClientConfig.imageStaleTime / 24 / 60 / 60 / 1000,
    mutationTimeoutSeconds: appConfig.apiClientConfig.mutationTimeout / 1000,
  };

  const onSubmit = (values: QuerySettingsFormValues) => {
    const bustCache = values.defaultPageSize !== appConfig.apiClientConfig.defaultPageSize;
    updateAppConfig({
      apiClientConfig: {
        defaultPageSize: values.defaultPageSize,
        cacheTime: values.cacheTimeDays * 24 * 60 * 60 * 1000,
        retry: values.retry,
        staleTime: values.staleTimeMinutes * 60 * 1000,
        disruptionThreshold: values.disruptionThreshold,
        imageStaleTime: values.imageStaleTimeDays * 24 * 60 * 60 * 1000,
        mutationTimeout: values.mutationTimeoutSeconds * 1000,
        cacheBuster: bustCache ? generateNewCacheBuster() : appConfig.apiClientConfig.cacheBuster,
      },
    });
    if (bustCache) {
      queryClient.getQueryCache().clear();
      // This needs a moment to let any queries refresh.
      setTimeout(() => {
        refreshCacheStats();
      }, 1000);
    }
  };

  // The default cache buster is "version+build", not a date. Only a manual bust writes a date string.
  const lastBustDate = useMemo(() => {
    const parsed = new Date(appConfig.apiClientConfig.cacheBuster);
    return Number.isNaN(parsed.getTime()) ? undefined : parsed;
  }, [appConfig.apiClientConfig.cacheBuster]);

  const refreshCacheStats = useCallback(() => {
    const contents = queryClient.getQueryCache().getAll();
    logger.debug('refreshing stats, had count', contents.length);
    const cachedDates = contents
      .map(c => {
        return c.state.dataUpdatedAt;
      })
      .filter(v => v !== 0);
    if (cachedDates.length > 0) {
      const lowest = Math.min(...cachedDates);
      setOldestCacheItem(new Date(lowest));
    }
  }, [queryClient]);

  useEffect(() => {
    refreshCacheStats();
  }, [refreshCacheStats]);

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={isFetchingHealth} enabled={false} />}>
        <ListSubheader>Query Cache</ListSubheader>
        <DataFieldListItem title={'Oldest Item'} description={<RelativeTimeTag date={oldestCacheItem} />} />
        <DataFieldListItem
          title={'Query Item Count'}
          description={queryClient.getQueryCache().getAll().length.toString()}
        />
        <DataFieldListItem
          title={'Last Query Bust'}
          description={lastBustDate ? <RelativeTimeTag date={lastBustDate} /> : 'Never'}
        />
        <PaddedContentView padTop={true}>
          <PrimaryActionButton
            testID={'clearQueryCache-button'}
            buttonText={'Clear Query Cache'}
            onPress={bustQueryCache}
            buttonColor={theme.colors.twitarrNegativeButton}
            style={commonStyles.marginBottom}
          />
          <PrimaryActionButton
            testID={'clearImageCache-button'}
            buttonText={'Clear Image Cache'}
            onPress={clearImageCache}
            disabled={isClearingImageCache}
            isLoading={isClearingImageCache}
            buttonColor={theme.colors.twitarrNegativeButton}
            style={commonStyles.marginBottom}
          />
          {appConfig.enableDeveloperOptions && (
            <PrimaryActionButton
              testID={'queryKeys-button'}
              buttonText={'Query Keys'}
              onPress={() => openPath(AppPaths.queryKeysSettings())}
              buttonColor={theme.colors.twitarrNeutralButton}
            />
          )}
        </PaddedContentView>
        <FormSection title={'Pending Content'}>
          <SwitchRow
            testID={'pendingContentEnabled-switch'}
            label={'Queue When Offline'}
            value={pendingContentEnabled}
            onValueChange={onPendingContentChange}
            helperText={
              'When Twitarr cannot be reached, offer to queue new content and send it automatically once the server is back, or to save it as a draft. Turn this off if queued content is misbehaving: saving will simply fail while offline. Turning it off discards anything waiting to be sent. Drafts are kept.'
            }
          />
        </FormSection>
        {appConfig.enableDeveloperOptions && (
          <>
            <ListSection>
              <ListSubheader>Connection Disruption</ListSubheader>
              <DataFieldListItem title={'Error Count'} description={errorCount.toString()} />
              <PaddedContentView padTop={true}>
                <PrimaryActionButton
                  testID={'triggerDisruption-button'}
                  buttonText={'Trigger Disruption'}
                  onPress={triggerDisruption}
                  buttonColor={theme.colors.twitarrNegativeButton}
                  style={commonStyles.marginBottom}
                />
                <PrimaryActionButton
                  testID={'serverHealthCheck-button'}
                  buttonText={'Server Health Check'}
                  onPress={refetchHealth}
                  buttonColor={theme.colors.twitarrNeutralButton}
                />
              </PaddedContentView>
            </ListSection>
            <ListSection>
              <ListSubheader>Tuning</ListSubheader>
              <QuerySettingsForm initialValues={initialValues} onSubmit={onSubmit} />
            </ListSection>
          </>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
