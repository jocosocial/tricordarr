import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React, {useEffect} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AdminHuntForm} from '#src/Components/Forms/Admin/AdminHuntForm';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useClientSettings} from '#src/Context/Contexts/ClientSettingsContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useCanManageHunts} from '#src/Hooks/Hunt/useCanManageHunts';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {assertStickersWithinLimits, parseHuntPuzzlesJson} from '#src/Libraries/Admin/HuntPuzzles';
import {alertDeleteHunt} from '#src/Libraries/Alerts/AdminAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {leaveWithoutAsking} from '#src/Libraries/UnsavedWork';
import {routeHasID} from '#src/Navigation/Split/PaneModel';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useCreateHuntMutation, useDeleteHuntMutation, usePatchHuntMutation} from '#src/Queries/Admin/HuntMutations';
import {useHuntAdminQuery} from '#src/Queries/Admin/HuntQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {AdminHuntFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.huntEditScreen>;

/**
 * Creates a hunt, or edits an existing one and lists its puzzles. Only for users who can manage hunts.
 */
export const HuntEditScreen = (props: Props) => {
  const canManageHunts = useCanManageHunts();

  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={canManageHunts}>
        <DisabledFeatureScreen feature={SwiftarrFeature.hunts} onlyWhenOffForAll={true}>
          <HuntEditScreenInner {...props} />
        </DisabledFeatureScreen>
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const HuntEditScreenInner = ({route, navigation}: Props) => {
  const openPath = useOpenPath();
  const huntID = route.params?.huntID;
  const {data, isLoading} = useHuntAdminQuery({huntID: huntID ?? ''}, {enabled: !!huntID});
  const createMutation = useCreateHuntMutation();
  const patchMutation = usePatchHuntMutation();
  const deleteMutation = useDeleteHuntMutation();
  const {setSnackbarPayload} = useSnackbar();
  const {theme} = useAppTheme();
  const {maxImageSize} = useClientSettings();
  const getNavButtons = useAdminHeaderButtons(AppPaths.huntManageHelp());

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  /** Leaves the form after a delete, along with the hunt's own screen below it, which has nothing left to show. */
  const closeDeletedHunt = (deletedID: string) => {
    leaveWithoutAsking();
    const {routes, index} = navigation.getState();
    const isHuntBelow = routeHasID(routes[index - 1], [CommonStackComponents.huntScreen], 'huntID', deletedID);
    if (isHuntBelow && index > 1) {
      navigation.pop(2);
    } else {
      navigation.goBack();
    }
  };

  const initialValues: AdminHuntFormValues = {
    title: data?.title ?? '',
    description: data?.description ?? '',
    puzzlesJson: '',
  };

  const onSubmit = (values: AdminHuntFormValues, helpers: FormikHelpers<AdminHuntFormValues>) => {
    if (huntID) {
      patchMutation.mutate(
        {huntID, data: {title: values.title, description: values.description}},
        {
          onSuccess: () => {
            setSnackbarPayload({message: 'Hunt updated.', messageType: 'success'});
            navigation.goBack();
          },
          onSettled: () => helpers.setSubmitting(false),
        },
      );
      return;
    }
    try {
      const puzzles = values.puzzlesFile?.puzzles ?? parseHuntPuzzlesJson(values.puzzlesJson);
      assertStickersWithinLimits(puzzles, maxImageSize);
      createMutation.mutate(
        {title: values.title, description: values.description, puzzles},
        {
          onSuccess: () => {
            setSnackbarPayload({message: 'Hunt created.', messageType: 'success'});
            navigation.goBack();
          },
          onSettled: () => helpers.setSubmitting(false),
        },
      );
    } catch (error) {
      helpers.setFieldError('puzzlesJson', error instanceof Error ? error.message : String(error));
      helpers.setSubmitting(false);
    }
  };

  if (huntID && isLoading && !data) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <AdminHuntForm
          initialValues={initialValues}
          onSubmit={onSubmit}
          buttonText={huntID ? 'Save' : 'Create'}
          showPuzzlesField={!huntID}
        />
        {data && (
          <>
            {data.puzzles.length > 0 && (
              <RowGroup title={'Puzzles'}>
                {data.puzzles.map(puzzle => (
                  <DataFieldListItem
                    key={puzzle.puzzleID}
                    title={puzzle.title}
                    description={puzzle.answer ?? puzzle.body}
                    chevron={true}
                    onPress={() => openPath(AppPaths.huntPuzzleEdit(data.huntID, puzzle.puzzleID))}
                  />
                ))}
              </RowGroup>
            )}
            <PaddedContentView>
              <PrimaryActionButton
                testID={'huntDelete-button'}
                buttonText={'Delete Hunt'}
                buttonColor={theme.colors.twitarrNegativeButton}
                onPress={() =>
                  alertDeleteHunt(data.title, () =>
                    deleteMutation.mutate(data.huntID, {
                      onSuccess: () => {
                        setSnackbarPayload({message: 'Hunt deleted.', messageType: 'success'});
                        closeDeletedHunt(data.huntID);
                      },
                    }),
                  )
                }
                isLoading={deleteMutation.isPending}
                disabled={deleteMutation.isPending}
              />
            </PaddedContentView>
          </>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
