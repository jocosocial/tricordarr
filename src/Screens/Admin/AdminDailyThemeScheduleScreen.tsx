import {Formik} from 'formik';
import React, {useEffect, useState} from 'react';
import {Text} from 'react-native-paper';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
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
      <ListSection>
        <ListSubheader>{`${title} (${changes.length})`}</ListSubheader>
      </ListSection>
      {changes.map(change => {
        if ('proposed' in change) {
          return (
            <DataFieldListItem
              key={change.proposed.cruiseDay}
              title={`Day ${change.proposed.cruiseDay}: ${change.proposed.title}`}
              description={`${change.proposed.info}\nWas: ${change.existing.title} — ${change.existing.info}`}
            />
          );
        }
        return (
          <DataFieldListItem
            key={change.cruiseDay}
            title={`Day ${change.cruiseDay}: ${change.title}`}
            description={change.info}
          />
        );
      })}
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
  const [cruiseDayOffset, setCruiseDayOffset] = useState(0);
  const {data, refetch, isLoading} = useDailyThemeScheduleVerifyQuery({cruiseDayOffset});
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const applyMutation = useDailyThemeScheduleApplyMutation();
  const {setSnackbarPayload} = useSnackbar();
  const getNavButtons = useAdminHeaderButtons();

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const onPreview = (values: AdminDailyThemeScheduleOffsetFormValues) => {
    const trimmed = values.cruiseDayOffset.trim();
    setCruiseDayOffset(trimmed === '' ? 0 : parseInt(trimmed, 10));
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
            <FormView>
              <TextField
                name={'cruiseDayOffset'}
                testID={'cruiseDayOffset-field'}
                label={'Cruise Day Offset'}
                keyboardType={'numbers-and-punctuation'}
                infoText={
                  'Added to each theme day. Leave at 0 normally; use a large value (e.g. 201) to test with a schedule from outside the cruise week.'
                }
              />
              <PrimaryActionButton
                testID={'themeSchedulePreview-button'}
                buttonText={'Preview'}
                onPress={handleSubmit}
              />
            </FormView>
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
            <FormView>
              <BooleanField name={'skipNew'} testID={'skipNew-switch'} label={'Skip new themes'} />
              <BooleanField name={'skipDiff'} testID={'skipDiff-switch'} label={'Skip modified themes'} />
              <BooleanField name={'skipDelete'} testID={'skipDelete-switch'} label={'Skip deleted themes'} />
              <PrimaryActionButton
                testID={'themeScheduleApply-button'}
                buttonText={'Apply'}
                onPress={handleSubmit}
                disabled={nothingToApply || applyMutation.isPending}
                isLoading={applyMutation.isPending}
              />
            </FormView>
          )}
        </Formik>
      </ScrollingContentView>
    </AppView>
  );
};
