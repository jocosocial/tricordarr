import {Formik} from 'formik';
import React, {useEffect, useState} from 'react';
import {View} from 'react-native';
import {Text} from 'react-native-paper';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {PerformerImportModeButtons} from '#src/Components/Buttons/SegmentedButtons/PerformerImportModeButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {ColumnsView} from '#src/Components/Views/Content/ColumnsView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {usePageSpace} from '#src/Hooks/Layout/usePageSpace';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {alertApplyPerformerBulk} from '#src/Libraries/Alerts/AdminAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {usePerformerBulkApplyMutation} from '#src/Queries/Admin/PerformerBulkMutations';
import {usePerformerBulkVerifyQuery} from '#src/Queries/Admin/PerformerBulkQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {
  PerformerEventLinkPreviewData,
  PerformerUpdateDifferenceData,
  UpdatedPerformerData,
} from '#src/Structs/AdminControllerStructs';
import type {PerformerData, PerformerHeaderData} from '#src/Structs/ControllerStructs';
import type {AdminPerformerBulkApplyFormValues} from '#src/Types/FormValues';

/**
 * Reviews the staged bulk performer import as a diff against the database, in either Merge or Overwrite
 * mode, and applies it with the chosen options. With room for columns, how to apply it is beside what will change.
 */
export const AdminPerformerBulkVerifyScreen = () => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <DisabledFeatureScreen feature={SwiftarrFeature.performers}>
          <AdminPerformerBulkVerifyScreenInner />
        </DisabledFeatureScreen>
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

/** The review itself, once access and the feature are checked. */
const AdminPerformerBulkVerifyScreenInner = () => {
  const navigation = useCommonStack();
  const [overwrite, setOverwrite] = useState(false);
  const {data, refetch, isLoading} = usePerformerBulkVerifyQuery({overwrite});
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const applyMutation = usePerformerBulkApplyMutation();
  const {setSnackbarPayload} = useSnackbar();
  const getNavButtons = useAdminHeaderButtons(AppPaths.adminPerformersHelp());
  const {pageSpace, onLayout} = usePageSpace();

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const onApply = (values: AdminPerformerBulkApplyFormValues) => {
    alertApplyPerformerBulk(() => {
      applyMutation.mutate(
        {
          overwrite,
          linkEvents: values.linkEvents,
          processUpdates: values.processUpdates,
          processDeletes: values.processDeletes,
        },
        {
          onSuccess: () => {
            setSnackbarPayload({message: 'Performer import applied.', messageType: 'success'});
            navigation.goBack();
          },
        },
      );
    });
  };

  // How to apply the import, and the diff it applies. Side by side when the page has room, as the sidebar preset.
  const modeControls = (
    <>
      <PaddedContentView padTop={true}>
        <PerformerImportModeButtons overwrite={overwrite} setOverwrite={setOverwrite} />
      </PaddedContentView>
      <PaddedContentView>
        <Text>
          {overwrite
            ? 'Overwrite replaces every profile field and the years attended with the import, blanks included.'
            : 'Merge keeps existing values where the import is blank and adds to the years attended.'}{' '}
          Photos of existing performers are never changed.
        </Text>
      </PaddedContentView>
    </>
  );
  const applyForm = (
    <Formik initialValues={{linkEvents: true, processUpdates: true, processDeletes: false}} onSubmit={onApply}>
      {({handleSubmit}) => (
        <GroupedFormView>
          <FormSection>
            <BooleanField
              name={'linkEvents'}
              testID={'performerLinkEvents-switch'}
              label={'Link performers to events'}
            />
            <BooleanField
              name={'processUpdates'}
              testID={'performerProcessUpdates-switch'}
              label={'Update existing performers'}
            />
            <BooleanField
              name={'processDeletes'}
              testID={'performerProcessDeletes-switch'}
              label={'Process Deletes'}
              helperText={'Delete official performers that are not in the import. Leave off for a partial import.'}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              testID={'performerApply-button'}
              buttonText={'Apply Import'}
              onPress={handleSubmit}
              disabled={applyMutation.isPending}
              isLoading={applyMutation.isPending}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );

  const sideColumn = (
    <>
      {modeControls}
      {applyForm}
    </>
  );
  const diff = data && <PerformerImportDiff data={data} />;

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
            <Text>No staged import to review. Fetch or upload performers first.</Text>
          </PaddedContentView>
        )}
        {data && (
          <View onLayout={onLayout}>
            {pageSpace === 'single' ? (
              <>
                {modeControls}
                {diff}
                {applyForm}
              </>
            ) : (
              <ColumnsView preset={'sidebar'} columns={[sideColumn, diff]} />
            )}
          </View>
        )}
      </ScrollingContentView>
    </AppView>
  );
};

interface PerformerImportSectionProps {
  title: string;
  count: number;
  children: React.ReactNode;
}

/** A titled group of diff rows. Renders nothing when there are none. */
const PerformerImportSection = ({title, count, children}: PerformerImportSectionProps) => {
  if (!count) {
    return null;
  }
  return <RowGroup title={`${title} (${count})`}>{children}</RowGroup>;
};

/** The change groups of a staged performer import. */
const PerformerImportDiff = ({data}: {data: PerformerUpdateDifferenceData}) => {
  return (
    <>
      <PerformerImportSection title={'New'} count={data.newPerformers.length}>
        {data.newPerformers.map((performer: PerformerData) => (
          <DataFieldListItem
            key={`new-${performer.header.name}`}
            title={performer.header.name}
            description={performer.bio}
          />
        ))}
      </PerformerImportSection>
      <PerformerImportSection title={'Updated'} count={data.updatedPerformers.length}>
        {data.updatedPerformers.map((updated: UpdatedPerformerData) => (
          <DataFieldListItem
            key={`updated-${updated.header.id ?? updated.header.name}`}
            title={updated.header.name}
            description={updated.changedFields
              .map(change => `${change.fieldName}: ${change.oldValue} → ${change.newValue}`)
              .join('\n')}
          />
        ))}
      </PerformerImportSection>
      <PerformerImportSection title={'Event Links to Add'} count={data.eventLinksToAdd.length}>
        {data.eventLinksToAdd.map((link, index) => (
          <PerformerEventLinkItem key={`link-${index}`} link={link} />
        ))}
      </PerformerImportSection>
      <PerformerImportSection title={'Events Not Matched'} count={data.unmatchedScrapedEvents.length}>
        {data.unmatchedScrapedEvents.map((link, index) => (
          <PerformerEventLinkItem key={`unmatched-${index}`} link={link} />
        ))}
      </PerformerImportSection>
      <PerformerImportSection title={'Not in Import'} count={data.notInSourcePerformers.length}>
        {data.notInSourcePerformers.map((header: PerformerHeaderData) => (
          <DataFieldListItem key={`missing-${header.id ?? header.name}`} title={header.name} />
        ))}
      </PerformerImportSection>
      <RowGroup>
        <DataFieldListItem title={'Unchanged'} description={`${data.unchangedCount} performers`} inline />
      </RowGroup>
    </>
  );
};

/** One performer-to-event link preview row. */
const PerformerEventLinkItem = ({link}: {link: PerformerEventLinkPreviewData}) => {
  const when = link.eventLocation ? `${link.eventStartTime} · ${link.eventLocation}` : link.eventStartTime;
  return <DataFieldListItem title={`${link.performerName} → ${link.eventTitle}`} description={when} />;
};
