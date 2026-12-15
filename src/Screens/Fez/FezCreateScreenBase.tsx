import type {FormikHelpers} from 'formik';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {TimezoneWarningView} from '#src/Components/Views/Warnings/TimezoneWarningView';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {getScheduleItemStartEndTime} from '#src/Libraries/DateTime';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useFezCreateMutation} from '#src/Queries/Fez/FezMutations';
import type {FezContentData, FezData} from '#src/Structs/ControllerStructs';
import type {FezFormValues} from '#src/Types/FormValues';

export interface FezCreateScreenBaseFormProps {
  onSubmit: (values: FezFormValues, helpers: FormikHelpers<FezFormValues>) => void;
  initialValues: FezFormValues;
}

interface FezCreateScreenBaseProps {
  renderForm: (props: FezCreateScreenBaseFormProps) => React.ReactNode;
  initialValues: FezFormValues;
  buildFezContentData: (values: FezFormValues, startTime: Date, endTime: Date) => FezContentData;
  onSuccess: (response: FezData) => void;
  /** The path of the help screen (`AppPaths`) the Help button opens. */
  helpPath?: string;
  screenTitle?: string;
}

export const FezCreateScreenBase = ({
  renderForm,
  initialValues,
  buildFezContentData,
  onSuccess,
  helpPath,
  screenTitle,
}: FezCreateScreenBaseProps) => {
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const createMutation = useFezCreateMutation();

  const getNavButtons = useCallback(() => {
    if (helpPath === undefined) return undefined;
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(helpPath)} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [helpPath, openPath]);

  useEffect(() => {
    const options: {title?: string; headerRight?: () => React.ReactNode} = {};
    if (screenTitle !== undefined) options.title = screenTitle;
    if (helpPath !== undefined) options.headerRight = getNavButtons;
    navigation.setOptions(options);
  }, [navigation, screenTitle, helpPath, getNavButtons]);

  const onSubmit = (values: FezFormValues, helpers: FormikHelpers<FezFormValues>) => {
    helpers.setSubmitting(true);
    const {startTime, endTime} = getScheduleItemStartEndTime(values.startDate, values.startTime, values.duration);
    const fezContentData = buildFezContentData(values, startTime, endTime);

    createMutation.mutate(
      {fezContentData},
      {
        onSuccess: response => {
          onSuccess(response.data);
        },
        onSettled: () => {
          helpers.setSubmitting(false);
        },
      },
    );
  };

  return (
    <AppView>
      <TimezoneWarningView />
      <ScrollingContentView isStack={true}>{renderForm({onSubmit, initialValues})}</ScrollingContentView>
    </AppView>
  );
};
