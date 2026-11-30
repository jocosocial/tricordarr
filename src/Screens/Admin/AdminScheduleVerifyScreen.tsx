import {Formik} from 'formik';
import React, {useEffect} from 'react';
import {Text} from 'react-native-paper';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {FormView} from '#src/Components/Forms/FormView';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {alertApplySchedule} from '#src/Libraries/Alerts/AdminAlerts';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useScheduleApplyMutation} from '#src/Queries/Admin/ScheduleMutations';
import {useScheduleVerifyQuery} from '#src/Queries/Admin/ScheduleQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import {EventData} from '#src/Structs/ControllerStructs';
import {AdminScheduleApplyFormValues} from '#src/Types/FormValues';

const EventChangeList = ({title, events}: {title: string; events: EventData[]}) => {
  if (!events.length) {
    return null;
  }
  return (
    <>
      <ListSection>
        <ListSubheader>{`${title} (${events.length})`}</ListSubheader>
      </ListSection>
      {events.map(event => (
        <DataFieldListItem
          key={event.eventID}
          title={event.title}
          description={`${event.location} · ${new Date(event.startTime).toLocaleString()}`}
        />
      ))}
    </>
  );
};

export const AdminScheduleVerifyScreen = () => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminScheduleVerifyScreenInner />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminScheduleVerifyScreenInner = () => {
  const navigation = useCommonStack();
  const {data, refetch, isLoading} = useScheduleVerifyQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const applyMutation = useScheduleApplyMutation();
  const {setSnackbarPayload} = useSnackbar();
  const getNavButtons = useAdminHeaderButtons();

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const onApply = (values: AdminScheduleApplyFormValues) => {
    alertApplySchedule(() =>
      applyMutation.mutate(
        {forumPosts: values.addForumPosts, processDeletes: values.processDeletes},
        {
          onSuccess: () => {
            setSnackbarPayload({message: 'Schedule update applied.', messageType: 'success'});
          },
        },
      ),
    );
  };

  if (isLoading && !data) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {!data && (
          <PaddedContentView padTop={true}>
            <Text>No uploaded schedule to verify. Upload an ICS file first.</Text>
          </PaddedContentView>
        )}
        {data && (
          <>
            <EventChangeList title={'Created'} events={data.createdEvents} />
            <EventChangeList title={'Deleted'} events={data.deletedEvents} />
            <EventChangeList title={'Time Changes'} events={data.timeChangeEvents} />
            <EventChangeList title={'Location Changes'} events={data.locationChangeEvents} />
            <EventChangeList title={'Minor Changes'} events={data.minorChangeEvents} />
            <PaddedContentView padTop={true}>
              <Formik initialValues={{addForumPosts: true, processDeletes: false}} onSubmit={onApply}>
                {({handleSubmit}) => (
                  <FormView>
                    <BooleanField
                      name={'addForumPosts'}
                      testID={'forumPosts-switch'}
                      label={'Post schedule changes in event forum threads'}
                    />
                    <BooleanField
                      name={'processDeletes'}
                      testID={'processDeletes-switch'}
                      label={'Process Deletes'}
                      helperText={'Treat the uploaded file as the complete schedule. Leave off for a partial update.'}
                    />
                    <PrimaryActionButton
                      testID={'scheduleApply-button'}
                      buttonText={'Apply Update'}
                      onPress={handleSubmit}
                      isLoading={applyMutation.isPending}
                    />
                  </FormView>
                )}
              </Formik>
            </PaddedContentView>
          </>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
