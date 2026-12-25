import React, {useEffect, useState} from 'react';
import {Text} from 'react-native-paper';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {usePickFile} from '#src/Hooks/UI/usePickFile';
import {alertApplyPerformerLinks} from '#src/Libraries/Alerts/AdminAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {createLogger} from '#src/Libraries/Logger';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {usePerformerLinkApplyMutation, usePerformerLinkUploadMutation} from '#src/Queries/Admin/PerformerBulkMutations';
import {usePerformerLinkVerifyQuery} from '#src/Queries/Admin/PerformerBulkQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {EventPerformerValidationData} from '#src/Structs/AdminControllerStructs';

const logger = createLogger('AdminPerformerLinkScreen.tsx');

const XLSX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/**
 * Links official performers to events from the Full Schedule spreadsheet: upload it, check the counts
 * and any errors, then apply.
 */
export const AdminPerformerLinkScreen = () => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <DisabledFeatureScreen feature={SwiftarrFeature.performers}>
          <AdminPerformerLinkScreenInner />
        </DisabledFeatureScreen>
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminPerformerLinkScreenInner = () => {
  const navigation = useCommonStack();
  const [uploaded, setUploaded] = useState(false);
  const {data, refetch, isLoading} = usePerformerLinkVerifyQuery({enabled: uploaded});
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const uploadMutation = usePerformerLinkUploadMutation();
  const applyMutation = usePerformerLinkApplyMutation();
  const {setSnackbarPayload} = useSnackbar();
  const getNavButtons = useAdminHeaderButtons(AppPaths.adminPerformersHelp());
  const pickFile = usePickFile('spreadsheet');

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const handlePickUpload = async () => {
    const file = await pickFile([XLSX_MIME_TYPE]);
    if (!file) {
      return;
    }
    try {
      const base64 = await file.base64();
      uploadMutation.mutate(
        {base64},
        {
          onSuccess: () => {
            setUploaded(true);
            setSnackbarPayload({message: 'Spreadsheet uploaded. Check the counts next.', messageType: 'success'});
            void refetch();
          },
        },
      );
    } catch (error) {
      logger.error('Failed to read performer link spreadsheet', error);
      setSnackbarPayload({message: `Could not read spreadsheet: ${error}`, messageType: 'error'});
    }
  };

  const handleApply = () => {
    alertApplyPerformerLinks(() =>
      applyMutation.mutate(undefined, {
        onSuccess: () => {
          setSnackbarPayload({message: 'Performer links applied.', messageType: 'success'});
        },
      }),
    );
  };

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <PaddedContentView padTop={true}>
          <Text>
            Upload the schedule spreadsheet with a Full Schedule sheet that lists each event's featured performers.
            Import the performers and the schedule first, since this only links them. Applying replaces every link that
            was not added by hand and keeps the ones that were.
          </Text>
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'performerLinkUpload-button'}
            buttonText={'Upload Spreadsheet (.xlsx)'}
            onPress={handlePickUpload}
            disabled={uploadMutation.isPending || applyMutation.isPending}
            isLoading={uploadMutation.isPending}
          />
        </PaddedContentView>
        {uploaded && isLoading && !data && (
          <PaddedContentView>
            <Text>Checking the spreadsheet…</Text>
          </PaddedContentView>
        )}
        {data && <PerformerLinkSummary data={data} />}
        <PaddedContentView>
          <PrimaryActionButton
            testID={'performerLinkApply-button'}
            buttonText={'Apply Links'}
            onPress={handleApply}
            disabled={!data || uploadMutation.isPending || applyMutation.isPending}
            isLoading={applyMutation.isPending}
          />
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};

/** The counts and errors from checking an uploaded link spreadsheet. */
const PerformerLinkSummary = ({data}: {data: EventPerformerValidationData}) => {
  return (
    <>
      <ListSection>
        <ListSubheader>Spreadsheet Check</ListSubheader>
      </ListSection>
      <DataFieldListItem title={'Performers in Database'} description={data.oldPerformerCount} />
      <DataFieldListItem title={'Performers in Spreadsheet'} description={data.newPerformerCount} />
      <DataFieldListItem title={'Not in Database'} description={data.missingPerformerCount} />
      <DataFieldListItem title={'Without Events'} description={data.noEventsPerformerCount} />
      <DataFieldListItem title={'Events with Performers'} description={data.eventsWithPerformerCount} />
      <DataFieldListItem title={'Events Not Matched'} description={data.unmatchedEventCount} />
      {data.errors.length > 0 && <DataFieldListItem title={'Errors'} description={data.errors.join('\n')} />}
    </>
  );
};
