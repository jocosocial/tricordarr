import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React, {useEffect} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AdminClientAppForm} from '#src/Components/Forms/Admin/AdminClientAppForm';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {ClientAppPlatform} from '#src/Enums/ClientAppPlatform';
import {ClientAppPlatformHelpers} from '#src/Helpers/Enums/ClientAppPlatformHelpers';
import {alertDeleteClientApp} from '#src/Libraries/Alerts/AdminAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {leaveWithoutAsking} from '#src/Libraries/UnsavedWork';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {
  useCreateClientAppMutation,
  useDeleteClientAppMutation,
  useEditClientAppMutation,
} from '#src/Queries/Admin/ClientAppMutations';
import {useClientAppQuery} from '#src/Queries/Admin/ClientAppQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {ClientAppData, ClientAppUploadData} from '#src/Structs/AdminControllerStructs';
import type {AdminClientAppFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.adminClientAppEditScreen>;

export const AdminClientAppEditScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminClientAppEditLoader {...props} />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

/**
 * Loads the client app being edited by ID. Creating one has nothing to load.
 */
const AdminClientAppEditLoader = (props: Props) => {
  const clientAppID = props.route.params?.clientAppID;
  const {data, error, refetch} = useClientAppQuery(clientAppID);
  if (clientAppID === undefined) {
    return <AdminClientAppEditScreenInner {...props} app={undefined} />;
  }
  return (
    <LoadGateView data={data} error={error} refetch={refetch} errorMessage={'Unable to load this client app.'}>
      {loaded => <AdminClientAppEditScreenInner {...props} app={loaded} />}
    </LoadGateView>
  );
};

/** One link field per platform, filled from the app's links. */
const getLinkValues = (app: ClientAppData | undefined): Record<ClientAppPlatform, string> => {
  const links: Record<ClientAppPlatform, string> = {
    [ClientAppPlatform.web]: '',
    [ClientAppPlatform.ios]: '',
    [ClientAppPlatform.android]: '',
    [ClientAppPlatform.other]: '',
  };
  app?.links.forEach(link => {
    links[link.platform] = link.url;
  });
  return links;
};

/**
 * Create or edit form for one client app, with Delete for an existing one.
 */
const AdminClientAppEditScreenInner = ({navigation, app}: Props & {app: ClientAppData | undefined}) => {
  const createMutation = useCreateClientAppMutation();
  const editMutation = useEditClientAppMutation();
  const deleteMutation = useDeleteClientAppMutation();
  const {setSnackbarPayload} = useSnackbar();
  const {theme} = useAppTheme();
  const getNavButtons = useAdminHeaderButtons(AppPaths.adminClientAppsHelp());

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const initialValues: AdminClientAppFormValues = {
    name: app?.name ?? '',
    developer: app?.developer ?? '',
    // The server fills a blank sort name with the name, so showing that back would only make it look edited.
    sortName: app && app.sortName !== app.name ? app.sortName : '',
    description: app?.description ?? '',
    image: app?.image ? {filename: app.image} : {},
    links: getLinkValues(app),
    swiftarrClient: app?.swiftarrClient,
  };

  const toUpload = (values: AdminClientAppFormValues): ClientAppUploadData => ({
    name: values.name.trim(),
    developer: values.developer.trim(),
    description: values.description.trim(),
    sortName: values.sortName.trim() || undefined,
    image: values.image.image || values.image.filename ? values.image : undefined,
    links: ClientAppPlatformHelpers.all
      .filter(platform => values.links[platform].trim() !== '')
      .map(platform => ({platform, url: values.links[platform].trim()})),
    swiftarrClient: values.swiftarrClient,
  });

  const onSubmit = async (values: AdminClientAppFormValues, helpers: FormikHelpers<AdminClientAppFormValues>) => {
    const data = toUpload(values);
    try {
      if (app) {
        await editMutation.mutateAsync({clientAppID: app.clientAppID, data});
        setSnackbarPayload({message: 'Client app updated.', messageType: 'success'});
      } else {
        await createMutation.mutateAsync(data);
        setSnackbarPayload({message: 'Client app created.', messageType: 'success'});
      }
      navigation.goBack();
    } catch {
      // The mutation hook reports the error; the form stays open for another try.
    } finally {
      helpers.setSubmitting(false);
    }
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <AdminClientAppForm initialValues={initialValues} onSubmit={onSubmit} buttonText={app ? 'Save' : 'Create'} />
        {app && (
          <PaddedContentView>
            <PrimaryActionButton
              testID={'clientAppDeleteApp-button'}
              buttonColor={theme.colors.twitarrNegativeButton}
              textColor={theme.colors.onTwitarrNegativeButton}
              buttonText={'Delete'}
              onPress={() =>
                alertDeleteClientApp(() =>
                  deleteMutation.mutate(app.clientAppID, {
                    onSuccess: () => {
                      setSnackbarPayload({message: 'Client app deleted.', messageType: 'success'});
                      leaveWithoutAsking();
                      navigation.goBack();
                    },
                  }),
                )
              }
              disabled={deleteMutation.isPending}
              isLoading={deleteMutation.isPending}
            />
          </PaddedContentView>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
