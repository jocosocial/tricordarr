import {isAxiosError} from 'axios';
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
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {alertApplyLocationSched} from '#src/Libraries/Alerts/AdminAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useLocationSchedApplyMutation} from '#src/Queries/Admin/LocationMutations';
import {useAdminLocationsSchedVerifyQuery} from '#src/Queries/Admin/LocationQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {LocationUpdateDifferenceData} from '#src/Structs/AdminControllerStructs';
import type {ErrorResponse} from '#src/Structs/ControllerStructs';
import type {AdminLocationSchedApplyFormValues} from '#src/Types/FormValues';

export const AdminLocationsSchedVerifyScreen = () => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminLocationsSchedVerifyScreenInner />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

/** The server's reason for a failed request, or a generic one when it didn't send any. */
const getFailureReason = (error: unknown): string => {
  if (isAxiosError<ErrorResponse>(error) && error.response?.data?.reason) {
    return error.response.data.reason;
  }
  return 'Unable to load the venue list from Sched.';
};

/**
 * Reviews what loading Sched's venue list would do to the locations and applies it. The server fetches Sched for
 * both steps, and refuses with a message when it has no Sched API key; that message is shown here.
 */
const AdminLocationsSchedVerifyScreenInner = () => {
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const {data, error, refetch, isLoading} = useAdminLocationsSchedVerifyQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const applyMutation = useLocationSchedApplyMutation();
  const {setSnackbarPayload} = useSnackbar();
  const getNavButtons = useAdminHeaderButtons(AppPaths.adminLocationsHelp());

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const onApply = (values: AdminLocationSchedApplyFormValues) => {
    alertApplyLocationSched(() => {
      applyMutation.mutate(values, {
        onSuccess: () => {
          setSnackbarPayload({message: 'Locations updated from Sched.', messageType: 'success'});
          // The diff just applied no longer means anything, so back out to the locations list.
          openPath(AppPaths.adminLocations(), {mode: 'popToOrPush'});
        },
      });
    });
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
            <Text>{getFailureReason(error)}</Text>
          </PaddedContentView>
        )}
        {data && (
          <>
            <LocationDifferenceView data={data} />
            <Formik initialValues={{skipNew: false, skipDiff: false, skipDelete: false}} onSubmit={onApply}>
              {({handleSubmit}) => (
                <FormView>
                  <BooleanField
                    name={'skipNew'}
                    testID={'locationSkipNew-switch'}
                    label={'Skip new locations'}
                    helperText={"Don't add Sched venues that have no location yet."}
                  />
                  <BooleanField
                    name={'skipDiff'}
                    testID={'locationSkipDiff-switch'}
                    label={'Skip changed locations'}
                    helperText={"Don't update locations whose name or address changed in Sched."}
                  />
                  <BooleanField
                    name={'skipDelete'}
                    testID={'locationSkipDelete-switch'}
                    label={'Skip deletes'}
                    helperText={"Don't delete Sched locations that Sched no longer lists."}
                  />
                  <PrimaryActionButton
                    testID={'locationSchedApply-button'}
                    buttonText={'Apply Update'}
                    onPress={handleSubmit}
                    disabled={applyMutation.isPending}
                    isLoading={applyMutation.isPending}
                  />
                </FormView>
              )}
            </Formik>
          </>
        )}
      </ScrollingContentView>
    </AppView>
  );
};

/** The change groups of a Sched venue sync: new, changed and removed locations. */
const LocationDifferenceView = ({data}: {data: LocationUpdateDifferenceData}) => {
  const noChanges = !data.createdLocations.length && !data.modifiedLocations.length && !data.deletedLocations.length;
  return (
    <>
      {!!data.createdLocations.length && (
        <>
          <ListSection>
            <ListSubheader>{`New (${data.createdLocations.length})`}</ListSubheader>
          </ListSection>
          {data.createdLocations.map(proposed => (
            <DataFieldListItem key={`new-${proposed.schedID}`} title={proposed.name} description={proposed.address} />
          ))}
        </>
      )}
      {!!data.modifiedLocations.length && (
        <>
          <ListSection>
            <ListSubheader>{`Changed (${data.modifiedLocations.length})`}</ListSubheader>
          </ListSection>
          {data.modifiedLocations.map(({existing, proposed}) => (
            <DataFieldListItem
              key={`changed-${existing.locationID}`}
              title={existing.displayName}
              description={`${[proposed.name, proposed.address].filter(Boolean).join(', ')}`}
            />
          ))}
        </>
      )}
      {!!data.deletedLocations.length && (
        <>
          <ListSection>
            <ListSubheader>{`Removed (${data.deletedLocations.length})`}</ListSubheader>
          </ListSection>
          {data.deletedLocations.map(location => (
            <DataFieldListItem key={`removed-${location.locationID}`} title={location.displayName} />
          ))}
        </>
      )}
      {noChanges && (
        <PaddedContentView padTop={true}>
          <Text>The locations already match Sched.</Text>
        </PaddedContentView>
      )}
    </>
  );
};
