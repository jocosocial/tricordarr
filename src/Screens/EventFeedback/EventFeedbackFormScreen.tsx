import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {EventFeedbackForm} from '#src/Components/Forms/EventFeedbackForm';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useEventFeedbackCreateMutation} from '#src/Queries/EventFeedback/EventFeedbackMutations';
import {useEventFeedbackByUidQuery} from '#src/Queries/EventFeedback/EventFeedbackQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {EventFeedbackData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.eventFeedbackFormScreen>;

/**
 * Native replacement for `/eventfeedback/form/:event_uid`. Prefills from GET by UID, upserts via POST `/feedback`.
 */
export const EventFeedbackFormScreen = (props: Props) => {
  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpPath={AppPaths.eventFeedbackHelp()}>
        <DisabledFeatureScreen feature={SwiftarrFeature.eventFeedback} urlPath={'/eventfeedback'}>
          <EventFeedbackFormScreenInner {...props} />
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </LoggedInScreen>
  );
};

const EventFeedbackFormScreenInner = ({navigation, route}: Props) => {
  const openPath = useOpenPath();
  const {eventUID} = route.params;
  const {data, refetch, isLoading, isFetching} = useEventFeedbackByUidQuery({eventUID});
  const {refreshing, onRefresh} = useRefresh({refresh: refetch, isRefreshing: isFetching});
  const createMutation = useEventFeedbackCreateMutation();
  const {setSnackbarPayload} = useSnackbar();
  const [isSaved, setIsSaved] = useState(false);

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.eventFeedbackHelp())} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  // Not in the mutation's callback: the form asks before unsaved changes are left, until it has rendered as saved.
  useEffect(() => {
    if (isSaved) {
      navigation.goBack();
    }
  }, [isSaved, navigation]);

  const initialValues: EventFeedbackData | undefined = useMemo(() => {
    if (!data) {
      return undefined;
    }
    return {
      eventUID,
      eventTitle: data.eventTitle,
      eventLocation: data.eventLocation,
      eventTime: data.eventTime,
      hostName: data.hostName,
      attendance: data.attendance,
      recapString: data.recapString,
      issuesString: data.issuesString,
    };
  }, [data, eventUID]);

  const isEdit = !!data?.reportModDate;

  const onSubmit = (values: EventFeedbackData, helpers: FormikHelpers<EventFeedbackData>) => {
    createMutation.mutate(values, {
      onSuccess: () => {
        helpers.resetForm();
        setSnackbarPayload({
          message: isEdit ? 'Feedback updated successfully!' : 'Feedback submitted successfully!',
          messageType: 'success',
        });
        setIsSaved(true);
      },
      onSettled: () => {
        helpers.setSubmitting(false);
      },
    });
  };

  if (isLoading || !initialValues) {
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
        <EventFeedbackForm
          onSubmit={onSubmit}
          initialValues={initialValues}
          buttonText={isEdit ? 'Update' : 'Submit'}
          isEdit={isEdit}
          isSaved={isSaved}
        />
      </ScrollingContentView>
    </AppView>
  );
};
