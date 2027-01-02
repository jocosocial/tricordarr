import {Formik} from 'formik';
import React, {useEffect} from 'react';
import {Text} from 'react-native-paper';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {ScheduleDifferenceView} from '#src/Components/Views/Admin/ScheduleDifferenceView';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useScheduleApplyMutation} from '#src/Queries/Admin/ScheduleMutations';
import {useScheduleVerifyQuery} from '#src/Queries/Admin/ScheduleQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {AdminScheduleApplyFormValues} from '#src/Types/FormValues';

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
  const openPath = useOpenPath();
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
    applyMutation.mutate(
      {forumPosts: values.addForumPosts, processDeletes: values.processDeletes},
      {
        onSuccess: () => {
          setSnackbarPayload({message: 'Schedule update applied.', messageType: 'success'});
          // The diff just applied no longer means anything, so back out to Manage Schedule. popTo drops this
          // screen, or replaces it when Manage Schedule is not in the stack (a link straight to Verify).
          openPath(AppPaths.adminScheduleManage(), {mode: 'popToOrPush'});
        },
      },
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
            <Text>No staged schedule to verify. Upload or fetch a schedule first.</Text>
          </PaddedContentView>
        )}
        {data && (
          <>
            <ScheduleDifferenceView diff={data} />
            <Formik initialValues={{addForumPosts: true, processDeletes: false}} onSubmit={onApply}>
              {({handleSubmit}) => (
                <GroupedFormView>
                  <FormSection>
                    <BooleanField
                      name={'addForumPosts'}
                      testID={'forumPosts-switch'}
                      label={'Post schedule changes in event forum threads'}
                    />
                    <BooleanField
                      name={'processDeletes'}
                      testID={'processDeletes-switch'}
                      label={'Process Deletes'}
                      helperText={'Treat the staged schedule as the complete schedule. Leave off for a partial update.'}
                    />
                  </FormSection>
                  <FormView>
                    <PrimaryActionButton
                      testID={'scheduleApply-button'}
                      buttonText={'Apply Update'}
                      onPress={handleSubmit}
                      disabled={applyMutation.isPending}
                      isLoading={applyMutation.isPending}
                    />
                  </FormView>
                </GroupedFormView>
              )}
            </Formik>
          </>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
