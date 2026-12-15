import type {StackScreenProps} from '@react-navigation/stack';
import {Formik} from 'formik';
import React, {useEffect, useState} from 'react';
import {Text} from 'react-native-paper';
import * as Yup from 'yup';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormView} from '#src/Components/Forms/FormView';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useAdminAccess} from '#src/Hooks/Admin/useAdminAccess';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {parseSchedSessionExport} from '#src/Libraries/Admin/SchedSessionExport';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {
  useSchedSessionFetchMutation,
  useSchedSessionUploadMutation,
  useScheduleReloadMutation,
  useScheduleUploadMutation,
} from '#src/Queries/Admin/ScheduleMutations';
import {useScheduleLogQuery} from '#src/Queries/Admin/ScheduleQueries';
import {useReloadNotificationsMutation} from '#src/Queries/Admin/SeedMutations';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {AdminSchedSessionUploadFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.adminScheduleScreen>;

interface UploadForm {
  schedule: string;
}

const schedSessionValidationSchema = Yup.object().shape({
  sessions: Yup.string()
    .required('Paste the Sched session export.')
    .test(
      'sched-session-export',
      'Not a Sched session export: expected a JSON array.',
      value => parseSchedSessionExport(value) !== undefined,
    ),
});

export const AdminScheduleScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminScheduleScreenInner {...props} />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminScheduleScreenInner = ({navigation}: Props) => {
  const {data: logs, refetch, isLoading} = useScheduleLogQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const uploadMutation = useScheduleUploadMutation();
  const schedUploadMutation = useSchedSessionUploadMutation();
  const schedFetchMutation = useSchedSessionFetchMutation();
  const reloadMutation = useScheduleReloadMutation();
  const notifyMutation = useReloadNotificationsMutation();
  const {canReloadNotifications} = useAdminAccess();
  const {setSnackbarPayload} = useSnackbar();
  const [uploaded, setUploaded] = useState(false);
  const getNavButtons = useAdminHeaderButtons();
  // Each staging action replaces the staged schedule, so only one may run at a time.
  const staging = uploadMutation.isPending || schedUploadMutation.isPending || schedFetchMutation.isPending;

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const onUpload = (values: UploadForm) => {
    uploadMutation.mutate(
      {schedule: values.schedule},
      {
        onSuccess: () => {
          setUploaded(true);
          setSnackbarPayload({message: 'Schedule uploaded. Verify the changes next.', messageType: 'success'});
        },
      },
    );
  };

  const onSchedUpload = async (values: AdminSchedSessionUploadFormValues) => {
    const sessions = parseSchedSessionExport(values.sessions);
    if (!sessions) {
      return;
    }
    await schedUploadMutation.mutateAsync(sessions, {
      onSuccess: () => {
        setUploaded(true);
        setSnackbarPayload({message: 'Sched export uploaded. Verify the changes next.', messageType: 'success'});
      },
    });
  };

  const onSchedFetch = () => {
    schedFetchMutation.mutate(undefined, {
      onSuccess: () => {
        setUploaded(true);
        setSnackbarPayload({message: 'Schedule fetched from Sched. Verify the changes next.', messageType: 'success'});
      },
    });
  };

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <PaddedContentView padTop={true}>
          <Text>
            Stage a schedule by fetching it from Sched, pasting a Sched session export, or pasting an ICS file. Staging
            stores it on the server and replaces any schedule staged before. Verify shows the diff. Apply commits it.
          </Text>
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'scheduleSchedFetch-button'}
            buttonText={'Fetch From Sched'}
            onPress={onSchedFetch}
            disabled={staging}
            isLoading={schedFetchMutation.isPending}
          />
        </PaddedContentView>
        <Formik initialValues={{sessions: ''}} validationSchema={schedSessionValidationSchema} onSubmit={onSchedUpload}>
          {({handleSubmit, isSubmitting}) => (
            <FormView>
              <TextField
                name={'sessions'}
                testID={'scheduleSchedJson-input'}
                label={'Sched Session Export JSON'}
                multiline={true}
                numberOfLines={8}
                showErrorWithoutTouch={false}
              />
              <PrimaryActionButton
                testID={'scheduleSchedUpload-button'}
                buttonText={'Upload Sched Export'}
                onPress={handleSubmit}
                disabled={isSubmitting || staging}
                isLoading={schedUploadMutation.isPending}
              />
            </FormView>
          )}
        </Formik>
        <Formik initialValues={{schedule: ''}} onSubmit={onUpload}>
          {({handleSubmit, isSubmitting}) => (
            <FormView>
              <TextField
                name={'schedule'}
                testID={'ics-field'}
                label={'ICS File Contents'}
                multiline={true}
                numberOfLines={8}
              />
              <PrimaryActionButton
                testID={'scheduleUpload-button'}
                buttonText={'Upload ICS'}
                onPress={handleSubmit}
                disabled={isSubmitting || staging}
                isLoading={uploadMutation.isPending}
              />
            </FormView>
          )}
        </Formik>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'scheduleVerify-button'}
            buttonText={'Verify Uploaded Schedule'}
            onPress={() => navigation.push(CommonStackComponents.adminScheduleVerifyScreen)}
            disabled={!uploaded && !logs?.length}
          />
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'scheduleReload-button'}
            buttonText={'Reload and Apply From URL'}
            onPress={() =>
              reloadMutation.mutate(undefined, {
                onSuccess: () => {
                  setSnackbarPayload({message: 'Schedule reload started.', messageType: 'success'});
                  void refetch();
                },
              })
            }
            disabled={reloadMutation.isPending}
            isLoading={reloadMutation.isPending}
          />
        </PaddedContentView>
        {canReloadNotifications && (
          <PaddedContentView>
            <PrimaryActionButton
              testID={'notifyReload-button'}
              buttonText={'Rebuild Notification Caches'}
              onPress={() =>
                notifyMutation.mutate(undefined, {
                  onSuccess: () => {
                    setSnackbarPayload({message: 'Notification rebuild started.', messageType: 'success'});
                  },
                })
              }
              isLoading={notifyMutation.isPending}
            />
          </PaddedContentView>
        )}
        <ListSection>
          <ListSubheader>Update Log</ListSubheader>
        </ListSection>
        {!isLoading &&
          logs?.map(entry => (
            <DataFieldListItem
              key={entry.entryID}
              title={`${entry.automaticUpdate ? 'Automatic' : 'Manual'} · ${entry.changeCount} changes`}
              description={
                entry.error
                  ? `${new Date(entry.timestamp).toLocaleString()} · ${entry.error}`
                  : new Date(entry.timestamp).toLocaleString()
              }
              onPress={() => navigation.push(CommonStackComponents.adminScheduleLogScreen, {logID: entry.entryID})}
            />
          ))}
      </ScrollingContentView>
    </AppView>
  );
};
