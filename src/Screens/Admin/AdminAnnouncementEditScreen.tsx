import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React, {useEffect, useState} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AdminAnnouncementForm} from '#src/Components/Forms/Admin/AdminAnnouncementForm';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {PostAsUserWarningView} from '#src/Components/Views/Warnings/PostAsUserWarningView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {type PostAsValue, SELF_ACCOUNT} from '#src/Libraries/Account/PostAsAccounts';
import {alertDeleteAnnouncement} from '#src/Libraries/Alerts/AdminAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getCorrectedNow} from '#src/Libraries/Time/ClockSkew';
import {
  getShipTodayPickerDate,
  instantToPickerValues,
  pickerValuesToWallClockString,
} from '#src/Libraries/Time/ShipTime';
import {leaveWithoutAsking} from '#src/Libraries/UnsavedWork';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {
  useCreateAnnouncementMutation,
  useDeleteAnnouncementMutation,
  useEditAnnouncementMutation,
} from '#src/Queries/Admin/AnnouncementMutations';
import {useAnnouncementQuery} from '#src/Queries/Alert/AnnouncementQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {AnnouncementData} from '#src/Structs/ControllerStructs';
import type {AdminAnnouncementFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.adminAnnouncementEditScreen>;

export const AdminAnnouncementEditScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminAnnouncementEditLoader {...props} />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

/**
 * Loads the announcement being edited by ID, from the cache the list seeded. Creating one has nothing to load.
 */
const AdminAnnouncementEditLoader = (props: Props) => {
  const announcementID = props.route.params?.announcementID;
  const {data, error, refetch} = useAnnouncementQuery(announcementID);
  if (announcementID === undefined) {
    return <AdminAnnouncementEditScreenInner {...props} announcement={undefined} />;
  }
  return (
    <LoadGateView data={data} error={error} refetch={refetch} errorMessage={'Unable to load this announcement.'}>
      {announcement => <AdminAnnouncementEditScreenInner {...props} announcement={announcement} />}
    </LoadGateView>
  );
};

const AdminAnnouncementEditScreenInner = ({
  navigation,
  announcement,
}: Props & {announcement: AnnouncementData | undefined}) => {
  const createMutation = useCreateAnnouncementMutation();
  const editMutation = useEditAnnouncementMutation();
  const deleteMutation = useDeleteAnnouncementMutation();
  const {setSnackbarPayload} = useSnackbar();
  const [postAsUser, setPostAsUser] = useState<PostAsValue>(SELF_ACCOUNT);
  const getNavButtons = useAdminHeaderButtons(AppPaths.announcementHelp());

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);
  const {theme} = useAppTheme();

  const {zones} = useTimeZone();
  // Shown on the ship's clocks. A new announcement defaults to the end of the ship's day.
  const displayUntil = instantToPickerValues(announcement?.displayUntil, zones);
  const initialValues: AdminAnnouncementFormValues = {
    text: announcement?.text ?? '',
    displayUntilDate: displayUntil?.date ?? getShipTodayPickerDate(zones, getCorrectedNow()),
    displayUntilTime: displayUntil?.time ?? {hours: 23, minutes: 59},
    postAsUser: SELF_ACCOUNT,
  };
  // Editing never applies postAsUser server-side (it only preserves the existing author),
  // so the post-as picker only makes sense — and is only shown — when creating.
  const showPostAsOptions = !announcement;

  const onSubmit = (values: AdminAnnouncementFormValues, helpers: FormikHelpers<AdminAnnouncementFormValues>) => {
    const data = {
      text: values.text,
      // A ship wall clock, so the server places it on the ship's clocks that day whatever zone this phone is in.
      displayUntil: pickerValuesToWallClockString({date: values.displayUntilDate, time: values.displayUntilTime}),
      postAsUser: values.postAsUser !== SELF_ACCOUNT ? values.postAsUser : undefined,
    };
    if (announcement) {
      editMutation.mutate(
        {announcementID: announcement.id, data},
        {
          onSuccess: () => {
            setSnackbarPayload({message: 'Announcement updated.', messageType: 'success'});
            navigation.goBack();
          },
          onSettled: () => helpers.setSubmitting(false),
        },
      );
      return;
    }
    createMutation.mutate(data, {
      onSuccess: () => {
        setSnackbarPayload({message: 'Announcement created.', messageType: 'success'});
        navigation.goBack();
      },
      onSettled: () => helpers.setSubmitting(false),
    });
  };

  return (
    <AppView>
      <PostAsUserWarningView username={postAsUser === SELF_ACCOUNT ? undefined : postAsUser} />
      <ScrollingContentView isStack={true}>
        <AdminAnnouncementForm
          initialValues={initialValues}
          onSubmit={onSubmit}
          buttonText={announcement ? 'Save' : 'Create'}
          showPostAsOptions={showPostAsOptions}
          onPostAsUserChange={setPostAsUser}
        />
        {announcement && (
          <PaddedContentView>
            <PrimaryActionButton
              testID={'announcementDelete-button'}
              buttonText={'Delete'}
              buttonColor={theme.colors.twitarrNegativeButton}
              onPress={() =>
                alertDeleteAnnouncement(() =>
                  deleteMutation.mutate(announcement.id, {
                    onSuccess: () => {
                      setSnackbarPayload({message: 'Announcement deleted.', messageType: 'success'});
                      leaveWithoutAsking();
                      navigation.goBack();
                    },
                  }),
                )
              }
              isLoading={deleteMutation.isPending}
            />
          </PaddedContentView>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
