import type {StackScreenProps} from '@react-navigation/stack';
import React, {useEffect} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {PerformerForm} from '#src/Components/Forms/Performer/PerformerForm';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {alertDeletePerformer} from '#src/Libraries/Alerts/PerformerAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getPerformerFormValues, toPerformerUploadData} from '#src/Libraries/Performer/PerformerForm';
import {leaveWithoutAsking} from '#src/Libraries/UnsavedWork';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {
  usePerformerAdminCreateMutation,
  usePerformerAdminEditMutation,
  usePerformerDeleteMutation,
} from '#src/Queries/Performer/PerformerMutations';
import {usePerformerQuery} from '#src/Queries/Performer/PerformerQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {PerformerData} from '#src/Structs/ControllerStructs';
import type {PerformerFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.adminPerformerEditScreen>;

/**
 * Lets TwitarrTeam add an official performer, or edit or delete any performer. Shadow performers can't be added here,
 * because Swiftarr ties their profile to the user who makes it.
 */
export const AdminPerformerEditScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  const performerID = props.route.params?.performer;
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <DisabledFeatureScreen feature={SwiftarrFeature.performers} urlPath={'/admin/performer/add'}>
          {performerID === undefined ? (
            <AdminPerformerEditScreenInner {...props} />
          ) : (
            <AdminPerformerEditLoader {...props} performerID={performerID} />
          )}
        </DisabledFeatureScreen>
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

/** Loads the performer being edited by ID, from the cache the performer screen filled. */
const AdminPerformerEditLoader = ({performerID, ...props}: Props & {performerID: string}) => {
  const {data, error, refetch} = usePerformerQuery(performerID);
  return (
    <LoadGateView data={data} error={error} refetch={refetch} errorMessage={'Unable to load this performer.'}>
      {performer => <AdminPerformerEditScreenInner {...props} performer={performer} />}
    </LoadGateView>
  );
};

const AdminPerformerEditScreenInner = ({navigation, performer}: Props & {performer?: PerformerData}) => {
  const openPath = useOpenPath();
  const createMutation = usePerformerAdminCreateMutation();
  const editMutation = usePerformerAdminEditMutation();
  const deleteMutation = usePerformerDeleteMutation();
  const {setSnackbarPayload} = useSnackbar();
  const {startDate} = useCruise();
  const {theme} = useAppTheme();
  const getNavButtons = useAdminHeaderButtons(AppPaths.adminPerformersHelp());

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const isOfficialPerformer = performer?.header.isOfficialPerformer ?? true;
  const initialValues = performer
    ? getPerformerFormValues(performer)
    : {...getPerformerFormValues(), yearsAttended: String(startDate.getFullYear())};

  /** Awaits the mutation so Formik keeps the submit button disabled until the request settles. */
  const onSubmit = async (values: PerformerFormValues) => {
    const performerData = toPerformerUploadData(values, {performer, isOfficialPerformer});
    try {
      if (performer?.header.id) {
        await editMutation.mutateAsync({performerID: performer.header.id, performerData});
      } else {
        await createMutation.mutateAsync({performerData});
      }
      setSnackbarPayload({message: performer ? 'Performer updated.' : 'Performer added.', messageType: 'success'});
      navigation.goBack();
    } catch {
      // useTokenAuthMutation surfaces the error in a snackbar.
    }
  };

  /** Confirm, then delete the performer and leave, as the screen beneath may be the performer's own page. */
  const onDelete = (deleted: PerformerData) =>
    alertDeletePerformer(deleted.header.name, () =>
      deleteMutation.mutate(
        {performerID: deleted.header.id, performer: deleted},
        {
          onSuccess: () => {
            setSnackbarPayload({message: 'Performer deleted.', messageType: 'success'});
            leaveWithoutAsking();
            openPath(AppPaths.performers());
          },
        },
      ),
    );

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <PerformerForm
          initialValues={initialValues}
          onSubmit={onSubmit}
          buttonText={performer ? 'Save' : 'Add'}
          variant={isOfficialPerformer ? 'official' : 'shadow'}
          nameInfoText={
            performer ? undefined : 'If a performer already has this exact name, this replaces their whole profile.'
          }
          disabled={deleteMutation.isPending}
        />
        {performer && (
          <PaddedContentView>
            <PrimaryActionButton
              testID={'performerDelete-button'}
              buttonText={'Delete'}
              buttonColor={theme.colors.twitarrNegativeButton}
              onPress={() => onDelete(performer)}
              disabled={editMutation.isPending}
              isLoading={deleteMutation.isPending}
            />
          </PaddedContentView>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
