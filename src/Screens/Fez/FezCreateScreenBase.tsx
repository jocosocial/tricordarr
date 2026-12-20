import type {FormikHelpers} from 'formik';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {TimezoneWarningView} from '#src/Components/Views/Warnings/TimezoneWarningView';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {AppIcons} from '#src/Enums/Icons';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useIdempotencyKey} from '#src/Hooks/Util/useIdempotencyKey';
import {getFezContentFingerprint} from '#src/Libraries/Network/IdempotencyKey';
import {isHttpConflictError, isUnansweredError} from '#src/Libraries/Network/Retry';
import {getContentTimesFromForm, type ScheduleContentTimes} from '#src/Libraries/Time/ScheduleFormTime';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useFezCreateMutation} from '#src/Queries/Fez/FezMutations';
import type {FezContentData, FezData} from '#src/Structs/ControllerStructs';
import type {FezFormValues} from '#src/Types/FormValues';

export interface FezCreateScreenBaseFormProps {
  onSubmit: (values: FezFormValues, helpers: FormikHelpers<FezFormValues>) => void | Promise<void>;
  initialValues: FezFormValues;
}

interface FezCreateScreenBaseProps {
  renderForm: (props: FezCreateScreenBaseFormProps) => React.ReactNode;
  initialValues: FezFormValues;
  /** Builds the request. `times` are the form's start and end as ship wall clocks, ready to send. */
  buildFezContentData: (values: FezFormValues, times: ScheduleContentTimes) => FezContentData;
  onSuccess: (response: FezData) => void;
  /** The path of the help screen (`AppPaths`) the Help button opens. */
  helpPath?: string;
  screenTitle?: string;
  /**
   * Makes the form usable while the server cannot be reached: called instead of failing when the server is
   * known to be unreachable (`attempted` false), and after a create request that got no answer (`attempted`
   * true). The handler asks the user what to do with the content and keeps it. Screens that do not pass it
   * fail with the usual error.
   */
  onOfflineSubmit?: (args: FezCreateOfflineSubmitArgs) => Promise<void>;
  /** The outbox item the form was opened from, removed once the server has created it. */
  outboxID?: string;
}

export interface FezCreateOfflineSubmitArgs {
  /** The request as it would have been sent, idempotency key included. */
  fezContentData: FezContentData;
  values: FezFormValues;
  /** True when a request went out and got no answer, so the content may already be on the server. */
  attempted: boolean;
}

export const FezCreateScreenBase = ({
  renderForm,
  initialValues,
  buildFezContentData,
  onSuccess,
  helpPath,
  screenTitle,
  onOfflineSubmit,
  outboxID,
}: FezCreateScreenBaseProps) => {
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const {disruptionDetected} = useSwiftarrQueryClient();
  const createMutation = useFezCreateMutation({offlinePrompt: onOfflineSubmit !== undefined});
  const {keyFor, clear: clearIdempotencyKey} = useIdempotencyKey();
  const {zones} = useTimeZone();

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

  /**
   * Creates the chat. The idempotency key is the same for as long as the same content is submitted, so
   * submitting again after a request that got no answer (here, or later from the outbox) cannot create a
   * second copy. Awaited so Formik keeps the button disabled until the request, and any prompt that
   * follows it, is over.
   */
  const onSubmit = async (values: FezFormValues) => {
    const content = buildFezContentData(values, getContentTimesFromForm(values, zones));
    const fezContentData = {...content, idempotencyKey: keyFor(getFezContentFingerprint(content))};

    if (onOfflineSubmit && disruptionDetected) {
      await onOfflineSubmit({fezContentData, values, attempted: false});
      return;
    }
    try {
      const response = await createMutation.mutateAsync({fezContentData, outboxID});
      clearIdempotencyKey();
      onSuccess(response.data);
    } catch (error) {
      // The mutation hook has already reported the error, unless the offline handler takes it from here.
      if (error instanceof Error && isHttpConflictError(error)) {
        clearIdempotencyKey();
      }
      if (onOfflineSubmit && isUnansweredError(error)) {
        await onOfflineSubmit({fezContentData, values, attempted: true});
      }
    }
  };

  return (
    <AppView>
      <TimezoneWarningView />
      <ScrollingContentView isStack={true}>{renderForm({onSubmit, initialValues})}</ScrollingContentView>
    </AppView>
  );
};
