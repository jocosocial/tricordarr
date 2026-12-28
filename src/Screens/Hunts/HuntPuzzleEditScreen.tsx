import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React, {useEffect} from 'react';
import {Text} from 'react-native-paper';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {AdminPuzzleForm} from '#src/Components/Forms/Admin/AdminPuzzleForm';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useRoles} from '#src/Context/Contexts/RoleContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {hintsToJson, parseHintsJson} from '#src/Libraries/Admin/HuntPuzzles';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getCorrectedNow} from '#src/Libraries/Time/ClockSkew';
import {getShipTodayPickerDate, instantToPickerValues, pickerValuesToInstant} from '#src/Libraries/Time/ShipTime';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {usePatchHuntPuzzleMutation} from '#src/Queries/Admin/HuntMutations';
import {useHuntAdminQuery} from '#src/Queries/Admin/HuntQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {HuntPuzzlePatchData} from '#src/Structs/AdminControllerStructs';
import type {AdminHuntPuzzleFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.huntPuzzleEditScreen>;

/**
 * Edits one puzzle within a hunt. Same Hunt Manager or TwitarrTeam checkpoint as HuntManageScreen.
 */
export const HuntPuzzleEditScreen = (props: Props) => {
  const {hasHuntManager} = useRoles();
  const {hasTwitarrTeam} = usePrivilege();

  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasHuntManager || hasTwitarrTeam}>
        <DisabledFeatureScreen feature={SwiftarrFeature.hunts} onlyWhenOffForAll={true}>
          <HuntPuzzleEditScreenInner {...props} />
        </DisabledFeatureScreen>
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const HuntPuzzleEditScreenInner = ({route, navigation}: Props) => {
  const {huntID, puzzleID} = route.params;
  const {data, isLoading} = useHuntAdminQuery({huntID});
  const mutation = usePatchHuntPuzzleMutation();
  const {setSnackbarPayload} = useSnackbar();
  const getNavButtons = useAdminHeaderButtons(AppPaths.huntManageHelp());

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const puzzle = data?.puzzles.find(item => item.puzzleID === puzzleID);
  const {zones} = useTimeZone();
  // The unlock time is a real instant on the server; the form shows and takes it on the ship's clocks.
  const existing = instantToPickerValues(puzzle?.unlockTime, zones);

  const initialValues: AdminHuntPuzzleFormValues = {
    title: puzzle?.title ?? '',
    body: puzzle?.body ?? '',
    answer: puzzle?.answer ?? '',
    unlockTimeDate: existing?.date ?? getShipTodayPickerDate(zones, getCorrectedNow()),
    unlockTimeTime: existing?.time ?? {hours: 8, minutes: 0},
    clearUnlockTime: !puzzle?.unlockTime,
    hintsJson: hintsToJson(puzzle?.hints),
  };

  const onSubmit = (values: AdminHuntPuzzleFormValues, helpers: FormikHelpers<AdminHuntPuzzleFormValues>) => {
    try {
      const payload: HuntPuzzlePatchData = {
        title: values.title,
        body: values.body,
        answer: values.answer,
        hints: parseHintsJson(values.hintsJson),
        unlockTime: values.clearUnlockTime
          ? null
          : pickerValuesToInstant(
              {
                date: values.unlockTimeDate ?? getShipTodayPickerDate(zones, getCorrectedNow()),
                time: values.unlockTimeTime,
              },
              zones,
            ).toISOString(),
      };
      mutation.mutate(
        {puzzleID, huntID, data: payload},
        {
          onSuccess: () => {
            setSnackbarPayload({message: 'Puzzle updated.', messageType: 'success'});
            navigation.goBack();
          },
          onSettled: () => helpers.setSubmitting(false),
        },
      );
    } catch (error) {
      helpers.setFieldError('hintsJson', error instanceof Error ? error.message : String(error));
      helpers.setSubmitting(false);
    }
  };

  if (isLoading && !data) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  if (!puzzle) {
    return (
      <AppView>
        <ScrollingContentView isStack={true}>
          <PaddedContentView padTop={true}>
            <Text>Puzzle not found.</Text>
          </PaddedContentView>
        </ScrollingContentView>
      </AppView>
    );
  }

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <AdminPuzzleForm initialValues={initialValues} stickerFilename={puzzle.stickerFilename} onSubmit={onSubmit} />
      </ScrollingContentView>
    </AppView>
  );
};
