import {useQueryClient} from '@tanstack/react-query';
import {FormikHelpers} from 'formik';
import {VEvent} from 'node-ical';
import pluralize from 'pluralize';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {View} from 'react-native';
import {Text} from 'react-native-paper';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {SchedImportForm} from '#src/Components/Forms/SchedImportForm';
import {ScheduleImportScreenActionsMenu} from '#src/Components/Menus/Schedule/ScheduleImportScreenActionsMenu';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {UserNotificationDataHelpers} from '#src/Helpers/Structs/ControllerStructsHelpers';
import {useEventCacheReducer} from '#src/Hooks/Events/useEventCacheReducer';
import {createLogger} from '#src/Libraries/Logger';
import {getCalFeedFromUrl, getEventUid} from '#src/Libraries/Schedule';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useEventFavoriteMutation} from '#src/Queries/Events/EventFavoriteMutations';
import {useEventsQuery} from '#src/Queries/Events/EventQueries';
import {SchedImportFormValues} from '#src/Types/FormValues';

const logger = createLogger('ScheduleImportScreen.tsx');

export const ScheduleImportScreen = () => {
  const navigation = useCommonStack();
  const {appConfig, updateAppConfig} = useConfig();
  const {data: twitarrEvents, refetch} = useEventsQuery({});
  const eventFavoriteMutation = useEventFavoriteMutation();
  const {updateFavorite} = useEventCacheReducer();
  const [log, setLog] = useState<string[]>([]);
  const {setSnackbarPayload} = useSnackbar();
  const {commonStyles} = useStyles();
  const queryClient = useQueryClient();

  const writeLog = (line: string) => setLog(prevLogs => [...prevLogs, line]);

  const initialValues = useMemo<SchedImportFormValues>(
    () => ({username: '', schedUrl: appConfig.schedBaseUrl}),
    [appConfig.schedBaseUrl],
  );

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <ScheduleImportScreenActionsMenu />
        </MaterialHeaderButtons>
      </View>
    );
  }, []);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const onSubmit = async (values: SchedImportFormValues, helpers: FormikHelpers<SchedImportFormValues>) => {
    setLog([]);
    updateAppConfig({
      ...appConfig,
      schedBaseUrl: values.schedUrl,
    });
    let successCount = 0,
      skipCount = 0;
    await refetch();
    if (!twitarrEvents) {
      logger.error('Unable to get events from Twitarr.');
      helpers.setSubmitting(false);
      return;
    }
    let schedEvents: VEvent[] = [];
    try {
      const schedUrl = `${values.schedUrl}/${values.username}.ics`;
      schedEvents = await getCalFeedFromUrl(schedUrl);
    } catch (error) {
      setSnackbarPayload({message: String(error), messageType: 'error'});
      helpers.setSubmitting(false);
      return;
    }

    const mutations = [];

    for (const schedEvent of schedEvents) {
      const schedEventUid = getEventUid(schedEvent.uid);
      const twitarrEvent = twitarrEvents.find(e => e.uid === schedEventUid);
      if (!twitarrEvent) {
        writeLog(`No match for event "${schedEvent.summary}" with UID ${schedEventUid}. Please favorite it manually.`);
        continue;
      }
      if (twitarrEvent.isFavorite) {
        skipCount += 1;
        continue;
      }
      mutations.push(
        eventFavoriteMutation
          .mutateAsync({
            eventID: twitarrEvent.eventID,
            action: 'favorite',
          })
          .then(() => updateFavorite(twitarrEvent, true)),
      );
    }
    await Promise.allSettled(mutations);
    successCount = mutations.length;
    if (successCount > 0) {
      // Favoriting changes server-side notification/countdown state that can't be derived
      // locally, so this one still needs a refetch.
      const invalidations = UserNotificationDataHelpers.getCacheKeys().map(key =>
        queryClient.invalidateQueries({queryKey: key}),
      );
      await Promise.all(invalidations);
    }
    writeLog('');
    if (successCount === 0 && skipCount === 0) {
      writeLog('Found no events to import. Check username and prerequisites above.');
    } else {
      writeLog(`Successfully processed ${successCount} ${pluralize('event', successCount)}.`);
      writeLog(`Skipped ${skipCount} ${pluralize('event', skipCount)} already favorited.`);
    }
    helpers.setSubmitting(false);
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpTopicView style={commonStyles.paddingTopSmall}>
          Import your Sched.com schedule favorites to Twitarr. See the Help screen for prerequisites and more details.
        </HelpTopicView>
        <SchedImportForm initialValues={initialValues} onSubmit={onSubmit} />
        <PaddedContentView>
          {log.map((line, index) => (
            <Text key={index} selectable={true} variant={'bodySmall'}>
              {line}
            </Text>
          ))}
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};
