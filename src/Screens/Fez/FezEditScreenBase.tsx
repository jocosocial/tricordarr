import type {FormikHelpers} from 'formik';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {FezCanceledView} from '#src/Components/Views/Static/FezCanceledView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {TimezoneWarningView} from '#src/Components/Views/Warnings/TimezoneWarningView';
import {FezType} from '#src/Enums/FezType';
import {AppIcons} from '#src/Enums/Icons';
import {useFezCacheReducer} from '#src/Hooks/Fez/useFezCacheReducer';
import {useFezData} from '#src/Hooks/Fez/useFezData';
import {useFezForm} from '#src/Hooks/Fez/useFezForm';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {requestScrollToTop} from '#src/Libraries/ScrollToTop';
import {getContentTimesFromForm, getEditTimeZoneID} from '#src/Libraries/Time/ScheduleFormTime';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {lfgJoinedListScrollFilter, LfgStackComponents} from '#src/Navigation/Stacks/Lfg/LfgStackComponents';
import {useFezUpdateMutation} from '#src/Queries/Fez/FezMutations';
import {useFezParticipantMutation} from '#src/Queries/Fez/Management/FezManagementUserMutations';
import {useUserProfileQuery} from '#src/Queries/User/UserQueries';
import type {FezData} from '#src/Structs/ControllerStructs';
import type {FezFormValues} from '#src/Types/FormValues';

export interface FezEditScreenBaseFormProps {
  /** The loaded fez, for forms that vary with its owner or type. */
  fez: FezData;
  onSubmit: (values: FezFormValues, helpers: FormikHelpers<FezFormValues>) => void | Promise<void>;
  initialValues: FezFormValues;
}

interface FezEditScreenBaseProps {
  fezID: string;
  renderForm: (props: FezEditScreenBaseFormProps) => React.ReactNode;
  /** The path of the help screen (`AppPaths`) the Help button opens. */
  helpPath?: string;
  screenTitle?: string;
  intent?: 'moderate';
}

/**
 * Shared edit screen for a fez (LFG or private event). Loads the fez by ID, from the query cache when it is
 * there, so the screen can be opened from a link as well as from another screen.
 */
export const FezEditScreenBase = ({fezID, ...props}: FezEditScreenBaseProps) => {
  const {fezData, error, refetch} = useFezData({fezID});

  return (
    <LoadGateView data={fezData} error={error} refetch={refetch} errorMessage={'Unable to load this item.'}>
      {fez => <FezEditScreenBaseInner fez={fez} {...props} />}
    </LoadGateView>
  );
};

interface FezEditScreenBaseInnerProps extends Omit<FezEditScreenBaseProps, 'fezID'> {
  fez: FezData;
}

/**
 * The edit form and submit handling for a loaded fez.
 */
const FezEditScreenBaseInner = ({fez, renderForm, helpPath, screenTitle, intent}: FezEditScreenBaseInnerProps) => {
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const updateMutation = useFezUpdateMutation();
  const participantMutation = useFezParticipantMutation();
  const {invalidateFez} = useFezCacheReducer();
  const {getInitialValuesFromFez, personalEventRequiresPrivate} = useFezForm();
  const {data: profilePublicData} = useUserProfileQuery();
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

  const initialValues = getInitialValuesFromFez(fez);

  /**
   * Submit the edited fez, then go back. The mutation hooks patch the fez caches and, for a moderator
   * edit, the fez moderation cache.
   *
   * A personalEvent that gains participants or is made unlisted is converted into a privateEvent.
   * The conversion is one-way and uses the same personalEventRequiresPrivate rule as creating one.
   * Swiftarr's update ignores `initialUsers`, so any invitees are added one at a time after the
   * conversion succeeds.
   */
  const onSubmit = async (values: FezFormValues) => {
    const {startTime, endTime} = getContentTimesFromForm(values, zones);
    const convertToPrivate = fez.fezType === FezType.personalEvent && personalEventRequiresPrivate(values);

    try {
      await updateMutation.mutateAsync({
        fezID: fez.fezID,
        fezContentData: {
          title: values.title,
          info: values.info,
          // Ship wall clocks. `timeZoneID` goes with them only while the start is untouched (see `getEditTimeZoneID`).
          startTime,
          endTime,
          timeZoneID: getEditTimeZoneID(values, {...initialValues, timeZoneID: fez.timeZoneID}),
          location: values.location,
          fezType: convertToPrivate ? FezType.privateEvent : values.fezType,
          // Seeded from the fez, so an unchanged value is a no-op server-side. Only the personal
          // event form can actually change it; every other type rejects a change.
          visibility: values.visibility,
          minCapacity: Number(values.minCapacity),
          maxCapacity: Number(values.maxCapacity),
          initialUsers: [],
        },
        moderation:
          intent === 'moderate' && profilePublicData ? {previousFez: fez, editor: profilePublicData.header} : undefined,
      });
    } catch {
      // useTokenAuthMutation surfaces the error in a snackbar.
      return;
    }

    if (convertToPrivate && values.initialUsers.length > 0) {
      try {
        for (const user of values.initialUsers) {
          await participantMutation.mutateAsync({
            fezID: fez.fezID,
            userID: user.userID,
            action: 'add',
          });
        }
      } catch {
        // The conversion landed but not every invitee did. Resync rather than guess at what the
        // server has; the error itself is surfaced in a snackbar.
        void invalidateFez(fez.fezID);
      }
    }

    requestScrollToTop(LfgStackComponents.lfgListScreen, lfgJoinedListScrollFilter);
    navigation.goBack();
  };

  return (
    <AppView>
      <TimezoneWarningView />
      <ScrollingContentView isStack={true}>
        {fez.cancelled && <FezCanceledView update={true} fezType={fez.fezType} />}
        {renderForm({fez, onSubmit, initialValues})}
      </ScrollingContentView>
    </AppView>
  );
};
