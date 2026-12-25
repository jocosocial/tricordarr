import React, {useEffect} from 'react';
import {Text} from 'react-native-paper';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {usePickFile} from '#src/Hooks/UI/usePickFile';
import {AppPaths} from '#src/Libraries/AppPaths';
import {createLogger} from '#src/Libraries/Logger';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {
  usePerformerBulkSchedFetchMutation,
  usePerformerBulkSchedUploadMutation,
  usePerformerBulkUploadMutation,
} from '#src/Queries/Admin/PerformerBulkMutations';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';

const logger = createLogger('AdminPerformerBulkScreen.tsx');

const JSON_MIME_TYPES = ['application/json', 'text/json', 'text/plain'];

/**
 * First step of a bulk performer import: stage a performer list on the server, from Sched or from a
 * file, then move on to reviewing it.
 */
export const AdminPerformerBulkScreen = () => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <DisabledFeatureScreen feature={SwiftarrFeature.performers}>
          <AdminPerformerBulkScreenInner />
        </DisabledFeatureScreen>
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminPerformerBulkScreenInner = () => {
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const {setSnackbarPayload} = useSnackbar();
  const getNavButtons = useAdminHeaderButtons(AppPaths.adminPerformersHelp());
  const pickFile = usePickFile('performer file');
  const fetchMutation = usePerformerBulkSchedFetchMutation();
  const schedUploadMutation = usePerformerBulkSchedUploadMutation();
  const uploadMutation = usePerformerBulkUploadMutation();
  const busy = fetchMutation.isPending || schedUploadMutation.isPending || uploadMutation.isPending;

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const onStaged = () => {
    setSnackbarPayload({message: 'Performers staged. Review the changes next.', messageType: 'success'});
    openPath(AppPaths.adminPerformerBulkVerify());
  };

  const onFetch = () => {
    fetchMutation.mutate(undefined, {onSuccess: onStaged});
  };

  /**
   * Picks a JSON file and stages it with the given mutation's `mutate`. The server validates the contents,
   * so a bad file comes back as an error from the upload rather than being checked here.
   */
  const pickAndStage = async (mutate: (vars: {json: string}, options: {onSuccess: () => void}) => void) => {
    const file = await pickFile(JSON_MIME_TYPES);
    if (!file) {
      return;
    }
    try {
      mutate({json: await file.text()}, {onSuccess: onStaged});
    } catch (error) {
      logger.error('Failed to read performer file', error);
      setSnackbarPayload({message: `Could not read file: ${error}`, messageType: 'error'});
    }
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <PaddedContentView padTop={true}>
          <Text>
            Stage a list of official performers on the server, then review what it would change before applying it.
            Whichever source you use replaces any import that is already staged.
          </Text>
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'performerSchedFetch-button'}
            buttonText={'Fetch from Sched'}
            onPress={onFetch}
            disabled={busy}
            isLoading={fetchMutation.isPending}
          />
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'performerSchedUpload-button'}
            buttonText={'Upload Sched Export (.json)'}
            onPress={() => pickAndStage(schedUploadMutation.mutate)}
            disabled={busy}
            isLoading={schedUploadMutation.isPending}
          />
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'performerUpload-button'}
            buttonText={'Upload Performer List (.json)'}
            onPress={() => pickAndStage(uploadMutation.mutate)}
            disabled={busy}
            isLoading={uploadMutation.isPending}
          />
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'performerReview-button'}
            buttonText={'Review Staged Import'}
            onPress={() => openPath(AppPaths.adminPerformerBulkVerify())}
            disabled={busy}
          />
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};
