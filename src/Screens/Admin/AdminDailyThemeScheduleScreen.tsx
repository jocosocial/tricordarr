import {keepPreviousData} from '@tanstack/react-query';
import {Formik, type FormikHelpers} from 'formik';
import React, {useEffect, useState} from 'react';
import {Text} from 'react-native-paper';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DailyThemeCard} from '#src/Components/Cards/MainScreen/DailyThemeCard';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {DailyThemeCardList} from '#src/Components/Lists/DailyThemeCardList';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {GroupHeading} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {alertApplyDailyThemeSchedule} from '#src/Libraries/Alerts/AdminAlerts';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useDailyThemeScheduleApplyMutation} from '#src/Queries/Admin/DailyThemeMutations';
import {useDailyThemeScheduleVerifyQuery} from '#src/Queries/Admin/DailyThemeQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {DailyThemeModifiedData, DailyThemeProposedData} from '#src/Structs/AdminControllerStructs';
import type {DailyThemeData} from '#src/Structs/ControllerStructs';
import type {
  AdminDailyThemeScheduleApplyFormValues,
  AdminDailyThemeScheduleOffsetFormValues,
} from '#src/Types/FormValues';

type ThemeChange = DailyThemeProposedData | DailyThemeData | DailyThemeModifiedData;

/**
 * A titled list of themes the apply would create, change or delete. Renders nothing when empty.
 */
const ThemeChangeList = ({title, changes}: {title: string; changes: ThemeChange[]}) => {
  if (!changes.length) {
    return null;
  }
  return (
    <>
      <GroupHeading title={`${title} (${changes.length})`} />
      <DailyThemeCardList>
        {changes.map(change => {
          if ('proposed' in change) {
            return (
              <DailyThemeCard
                key={change.proposed.cruiseDay}
                dailyTheme={change.proposed}
                cardTitle={`Theme for day #${change.proposed.cruiseDay}:`}
                note={`Was: ${change.existing.title} — ${change.existing.info}`}
                interactive={false}
              />
            );
          }
          return (
            <DailyThemeCard
              key={change.cruiseDay}
              dailyTheme={change}
              cardTitle={`Theme for day #${change.cruiseDay}:`}
              interactive={false}
            />
          );
        })}
      </DailyThemeCardList>
    </>
  );
};

/**
 * Admin screen that previews how the daily themes differ from the "Theme:" events in the schedule, and
 * applies the differences.
 */
export const AdminDailyThemeScheduleScreen = () => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminDailyThemeScheduleScreenInner />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const validateOffset = (values: AdminDailyThemeScheduleOffsetFormValues) => {
  const trimmed = values.cruiseDayOffset.trim();
  if (trimmed !== '' && !/^-?[0-9]+$/.test(trimmed)) {
    return {cruiseDayOffset: 'Enter a whole number.'};
  }
  return {};
};

const AdminDailyThemeScheduleScreenInner = () => {
  const navigation = useCommonStack();
  const {cruiseDayIndex} = useCruise();
  const [cruiseDayOffset, setCruiseDayOffset] = useState(0);
  // Keep showing the last preview while a new offset loads, so the form is not replaced by a loading view.
  const {data, refetch, isLoading, isPlaceholderData} = useDailyThemeScheduleVerifyQuery(
    {cruiseDayOffset},
    {placeholderData: keepPreviousData},
  );
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const applyMutation = useDailyThemeScheduleApplyMutation();
  const {setSnackbarPayload} = useSnackbar();
  const getNavButtons = useAdminHeaderButtons();

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  // Formik only clears isSubmitting itself for an async handler, and a field is disabled while it is set.
  const onPreview = (
    values: AdminDailyThemeScheduleOffsetFormValues,
    helpers: FormikHelpers<AdminDailyThemeScheduleOffsetFormValues>,
  ) => {
    const trimmed = values.cruiseDayOffset.trim();
    setCruiseDayOffset(trimmed === '' ? 0 : parseInt(trimmed, 10));
    helpers.setSubmitting(false);
  };

  const applyChanges = async (values: AdminDailyThemeScheduleApplyFormValues) => {
    await applyMutation.mutateAsync({...values, cruiseDayOffset});
    setSnackbarPayload({message: 'Daily themes updated from the schedule.', messageType: 'success'});
    navigation.goBack();
  };

  const onApply = (values: AdminDailyThemeScheduleApplyFormValues) => {
    alertApplyDailyThemeSchedule(() => {
      // Errors are shown by the mutation's own handler; this only stops an unhandled rejection.
      applyChanges(values).catch(() => undefined);
    });
  };

  if (isLoading && !data) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  const nothingToApply = !data || !(data.createdThemes.length + data.modifiedThemes.length + data.deletedThemes.length);

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <Formik<AdminDailyThemeScheduleOffsetFormValues>
          initialValues={{cruiseDayOffset: String(cruiseDayOffset)}}
          validate={validateOffset}
          onSubmit={onPreview}>
          {({handleSubmit}) => (
            <GroupedFormView>
              <FormSection
                title={'Offset'}
                leading={<DataFieldListItem inline={true} title={"Today's Cruise Day"} description={cruiseDayIndex} />}>
                <TextField
                  name={'cruiseDayOffset'}
                  testID={'cruiseDayOffset-field'}
                  label={'Cruise Day Offset'}
                  keyboardType={'numbers-and-punctuation'}
                  inline={true}
                  infoText={
                    'Added to each theme day. Leave at 0 normally; use a large value (e.g. 201) to test with a schedule from outside the cruise week.'
                  }
                />
              </FormSection>
              <FormView>
                <PrimaryActionButton
                  testID={'themeSchedulePreview-button'}
                  keyboardSubmit={true}
                  buttonText={'Preview'}
                  onPress={handleSubmit}
                />
              </FormView>
            </GroupedFormView>
          )}
        </Formik>
        {data && nothingToApply && (
          <PaddedContentView>
            <Text>Daily themes already match the schedule.</Text>
          </PaddedContentView>
        )}
        {data && (
          <>
            <ThemeChangeList title={'New'} changes={data.createdThemes} />
            <ThemeChangeList title={'Modified'} changes={data.modifiedThemes} />
            <ThemeChangeList title={'Deleted'} changes={data.deletedThemes} />
          </>
        )}
        <Formik<AdminDailyThemeScheduleApplyFormValues>
          initialValues={{skipNew: false, skipDiff: false, skipDelete: false}}
          onSubmit={onApply}>
          {({handleSubmit}) => (
            <GroupedFormView>
              <FormSection>
                <BooleanField name={'skipNew'} testID={'skipNew-switch'} label={'Skip new themes'} />
                <BooleanField name={'skipDiff'} testID={'skipDiff-switch'} label={'Skip modified themes'} />
                <BooleanField name={'skipDelete'} testID={'skipDelete-switch'} label={'Skip deleted themes'} />
              </FormSection>
              <FormView>
                <PrimaryActionButton
                  testID={'themeScheduleApply-button'}
                  buttonText={'Apply'}
                  onPress={handleSubmit}
                  // The listed changes are for the previous offset until the new preview loads.
                  disabled={nothingToApply || isPlaceholderData || applyMutation.isPending}
                  isLoading={applyMutation.isPending}
                />
              </FormView>
            </GroupedFormView>
          )}
        </Formik>
      </ScrollingContentView>
    </AppView>
  );
};
