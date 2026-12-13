import type {FormikHelpers} from 'formik';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ErrorView} from '#src/Components/Views/Static/ErrorView';
import {FezCanceledView} from '#src/Components/Views/Static/FezCanceledView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {TimezoneWarningView} from '#src/Components/Views/Warnings/TimezoneWarningView';
import {FezType} from '#src/Enums/FezType';
import {AppIcons} from '#src/Enums/Icons';
import {useFezCacheReducer} from '#src/Hooks/Fez/useFezCacheReducer';
import {useFezData} from '#src/Hooks/Fez/useFezData';
import {useFezForm} from '#src/Hooks/Fez/useFezForm';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useScrollToTopIntent} from '#src/Hooks/List/useScrollToTopIntent';
import {getScheduleItemStartEndTime} from '#src/Libraries/DateTime';
import {type HelpScreenComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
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
  helpScreen?: HelpScreenComponents;
  screenTitle?: string;
  intent?: 'moderate';
}

/**
 * Shared edit screen for a fez (LFG or private event). Loads the fez by ID, from the query cache when it is
 * there, so the screen can be opened from a link as well as from another screen.
 */
export const FezEditScreenBase = ({fezID, ...props}: FezEditScreenBaseProps) => {
  const {fezData, error, isLoading, refetch} = useFezData({fezID});
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});

  // A failed load, such as a link to a fez the user can't see, would otherwise spin forever.
  if (!fezData && error) {
    return (
      <ErrorView
        message={'Unable to load this item.'}
        refreshing={refreshing}
        onRefresh={onRefresh}
        onRetry={onRefresh}
      />
    );
  }

  if (isLoading || !fezData) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return <FezEditScreenBaseInner fez={fezData} {...props} />;
};

interface FezEditScreenBaseInnerProps extends Omit<FezEditScreenBaseProps, 'fezID'> {
  fez: FezData;
}

/**
 * The edit form and submit handling for a loaded fez.
 */
const FezEditScreenBaseInner = ({fez, renderForm, helpScreen, screenTitle, intent}: FezEditScreenBaseInnerProps) => {
  const navigation = useCommonStack();
  const updateMutation = useFezUpdateMutation();
  const participantMutation = useFezParticipantMutation();
  const {invalidateFez} = useFezCacheReducer();
  const dispatchScrollToTop = useScrollToTopIntent();
  const {getInitialValuesFromFez, personalEventRequiresPrivate} = useFezForm();
  const {data: profilePublicData} = useUserProfileQuery();

  const getNavButtons = useCallback(() => {
    if (helpScreen === undefined) return undefined;
    return (
      <View>
        <MaterialHeaderButtons>
          <Item
            title={'Help'}
            iconName={AppIcons.help}
            onPress={() => (navigation.push as (name: HelpScreenComponents) => void)(helpScreen)}
          />
        </MaterialHeaderButtons>
      </View>
    );
  }, [helpScreen, navigation]);

  useEffect(() => {
    const options: {title?: string; headerRight?: () => React.ReactNode} = {};
    if (screenTitle !== undefined) options.title = screenTitle;
    if (helpScreen !== undefined) options.headerRight = getNavButtons;
    navigation.setOptions(options);
  }, [navigation, screenTitle, helpScreen, getNavButtons]);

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
    const {startTime, endTime} = getScheduleItemStartEndTime(values.startDate, values.startTime, values.duration);
    const convertToPrivate = fez.fezType === FezType.personalEvent && personalEventRequiresPrivate(values);

    try {
      await updateMutation.mutateAsync({
        fezID: fez.fezID,
        fezContentData: {
          title: values.title,
          info: values.info,
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString(),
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

    dispatchScrollToTop(LfgStackComponents.lfgListScreen, lfgJoinedListScrollFilter);
    navigation.goBack();
  };

  const initialValues = getInitialValuesFromFez(fez);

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
