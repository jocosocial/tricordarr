import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React, {useEffect} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AdminDailyThemeForm} from '#src/Components/Forms/Admin/AdminDailyThemeForm';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {alertDeleteDailyTheme} from '#src/Libraries/Alerts/AdminAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {leaveWithoutAsking} from '#src/Libraries/UnsavedWork';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {
  useCreateDailyThemeMutation,
  useDeleteDailyThemeMutation,
  useEditDailyThemeMutation,
} from '#src/Queries/Admin/DailyThemeMutations';
import {useDailyThemeQuery} from '#src/Queries/Alert/DailyThemeQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {DailyThemeUploadData} from '#src/Structs/AdminControllerStructs';
import type {DailyThemeData} from '#src/Structs/ControllerStructs';
import type {AdminDailyThemeFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.adminDailyThemeEditScreen>;

export const AdminDailyThemeEditScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminDailyThemeEditLoader {...props} />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

/**
 * Finds the theme being edited by ID in the daily theme list cache, as Swiftarr has no endpoint for one theme.
 * Creating one has nothing to find.
 */
const AdminDailyThemeEditLoader = (props: Props) => {
  const themeID = props.route.params?.themeID;
  const {data, error, refetch} = useDailyThemeQuery();
  const theme = data?.find(candidate => candidate.themeID === themeID);
  if (themeID === undefined) {
    return <AdminDailyThemeEditScreenInner {...props} theme={undefined} />;
  }
  // The list loaded but has no such theme, for example one deleted since the link was made.
  const loadError = error ?? (data !== undefined && theme === undefined ? new Error('Theme not found.') : null);
  return (
    <LoadGateView data={theme} error={loadError} refetch={refetch} errorMessage={'Unable to load this theme.'}>
      {loaded => <AdminDailyThemeEditScreenInner {...props} theme={loaded} />}
    </LoadGateView>
  );
};

const AdminDailyThemeEditScreenInner = ({navigation, theme}: Props & {theme: DailyThemeData | undefined}) => {
  const openPath = useOpenPath();
  const createMutation = useCreateDailyThemeMutation();
  const editMutation = useEditDailyThemeMutation();
  const deleteMutation = useDeleteDailyThemeMutation();
  const {setSnackbarPayload} = useSnackbar();
  const getNavButtons = useAdminHeaderButtons();

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const initialValues: AdminDailyThemeFormValues = {
    title: theme?.title ?? '',
    info: theme?.info ?? '',
    cruiseDay: theme ? String(theme.cruiseDay) : '0',
    image: theme?.image ? {filename: theme.image} : {},
  };

  const toUpload = (values: AdminDailyThemeFormValues): DailyThemeUploadData => ({
    title: values.title,
    info: values.info,
    cruiseDay: Number(values.cruiseDay),
    image: values.image.image || values.image.filename ? values.image : undefined,
  });

  const onSubmit = (values: AdminDailyThemeFormValues, helpers: FormikHelpers<AdminDailyThemeFormValues>) => {
    const data = toUpload(values);
    if (theme) {
      editMutation.mutate(
        {themeID: theme.themeID, data},
        {
          onSuccess: () => {
            setSnackbarPayload({message: 'Daily theme updated.', messageType: 'success'});
            navigation.goBack();
          },
          onSettled: () => helpers.setSubmitting(false),
        },
      );
      return;
    }
    createMutation.mutate(data, {
      onSuccess: () => {
        setSnackbarPayload({message: 'Daily theme created.', messageType: 'success'});
        navigation.goBack();
      },
      onSettled: () => helpers.setSubmitting(false),
    });
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <AdminDailyThemeForm initialValues={initialValues} onSubmit={onSubmit} buttonText={theme ? 'Save' : 'Create'} />
        {theme && (
          <PaddedContentView>
            <PrimaryActionButton
              testID={'themeDelete-button'}
              buttonText={'Delete'}
              onPress={() =>
                alertDeleteDailyTheme(() =>
                  deleteMutation.mutate(theme.themeID, {
                    onSuccess: () => {
                      setSnackbarPayload({message: 'Daily theme deleted.', messageType: 'success'});
                      // The theme screen beneath this one would now show a theme that no longer exists.
                      leaveWithoutAsking();
                      openPath(AppPaths.dailyThemes());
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
