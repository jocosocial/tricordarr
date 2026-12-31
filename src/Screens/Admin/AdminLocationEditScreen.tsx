import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React, {useEffect} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {AdminLocationForm} from '#src/Components/Forms/Admin/AdminLocationForm';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {alertDeleteLocation} from '#src/Libraries/Alerts/AdminAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {leaveWithoutAsking} from '#src/Libraries/UnsavedWork';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {
  useCreateLocationMutation,
  useDeleteLocationMutation,
  useEditLocationMutation,
} from '#src/Queries/Admin/LocationMutations';
import {useAdminLocationsQuery} from '#src/Queries/Admin/LocationQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {LocationUploadData} from '#src/Structs/AdminControllerStructs';
import type {LocationData} from '#src/Structs/ControllerStructs';
import type {AdminLocationFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.adminLocationEditScreen>;

export const AdminLocationEditScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminLocationEditLoader {...props} />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

/**
 * Finds the location being edited by ID in the admin list, since the server has no single-location route.
 * Adding one has nothing to load.
 */
const AdminLocationEditLoader = (props: Props) => {
  const locationID = props.route.params?.locationID;
  const {data, error, refetch} = useAdminLocationsQuery({enabled: locationID !== undefined});
  if (locationID === undefined) {
    return <AdminLocationEditScreenInner {...props} location={undefined} />;
  }
  const location = data?.find(candidate => candidate.locationID === locationID);
  return (
    <LoadGateView
      data={location}
      // A loaded list without this ID (a link to a deleted location) is as much a failure as a failed load.
      error={error ?? (data ? new Error('Location not found') : undefined)}
      refetch={refetch}
      errorMessage={'Unable to load this location.'}>
      {loaded => <AdminLocationEditScreenInner {...props} location={loaded} />}
    </LoadGateView>
  );
};

/**
 * Add or edit form for one location, with Delete for an existing one.
 */
const AdminLocationEditScreenInner = ({navigation, location}: Props & {location: LocationData | undefined}) => {
  const createMutation = useCreateLocationMutation();
  const editMutation = useEditLocationMutation();
  const deleteMutation = useDeleteLocationMutation();
  const {setSnackbarPayload} = useSnackbar();
  const getNavButtons = useAdminHeaderButtons(AppPaths.adminLocationsHelp());

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const initialValues: AdminLocationFormValues = {
    name: location?.name ?? '',
    address: location?.address ?? '',
    isHidden: location?.isHidden ?? false,
  };

  const onSubmit = async (values: AdminLocationFormValues, helpers: FormikHelpers<AdminLocationFormValues>) => {
    const data: LocationUploadData = {
      name: values.name.trim(),
      address: values.address.trim(),
      isHidden: values.isHidden,
    };
    try {
      if (location) {
        await editMutation.mutateAsync({locationID: location.locationID, data});
        setSnackbarPayload({message: 'Location updated.', messageType: 'success'});
      } else {
        await createMutation.mutateAsync(data);
        setSnackbarPayload({message: 'Location added.', messageType: 'success'});
      }
      navigation.goBack();
    } catch {
      // The mutation hook reports the error; the form stays open for another try.
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const onDelete = location
    ? () =>
        alertDeleteLocation(() => {
          void deleteMutation.mutateAsync(location.locationID).then(
            () => {
              setSnackbarPayload({message: 'Location deleted.', messageType: 'success'});
              leaveWithoutAsking();
              navigation.goBack();
            },
            () => {
              // The mutation hook reports the error.
            },
          );
        })
    : undefined;

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <AdminLocationForm
          initialValues={initialValues}
          onSubmit={onSubmit}
          buttonText={location ? 'Save' : 'Add'}
          fromSched={!!location?.schedID}
          onDelete={onDelete}
          isDeleting={deleteMutation.isPending}
        />
      </ScrollingContentView>
    </AppView>
  );
};
