import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Text} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {FormSection} from '#src/Components/Forms/FormSection';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useRoles} from '#src/Context/Contexts/RoleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {alertDeleteProfile} from '#src/Libraries/Alerts/PerformerAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {usePerformerDeleteMutation} from '#src/Queries/Performer/PerformerMutations';
import {usePerformerSelfQuery} from '#src/Queries/Performer/PerformerQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {PerformerData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.performerSelfScreen>;

/**
 * Lets a user with the Shadow Event Performer role (or TwitarrTeam) manage their own performer
 * bio without attaching it to an event. TwitarrTeam can link it to events later.
 */
export const PerformerSelfScreen = (props: Props) => {
  const {hasPerformerSelfEditor} = useRoles();
  const {hasTwitarrTeam} = usePrivilege();

  return (
    <LoggedInScreen>
      <DisabledFeatureScreen feature={SwiftarrFeature.performers} urlPath={'/performer/shadow/self'}>
        <NoAccessScreen hasAccess={hasPerformerSelfEditor || hasTwitarrTeam}>
          <PerformerSelfScreenInner {...props} />
        </NoAccessScreen>
      </DisabledFeatureScreen>
    </LoggedInScreen>
  );
};

const PerformerSelfScreenInner = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const {data: performerData, error, refetch, isRefetching} = usePerformerSelfQuery();
  const performerDeleteMutation = usePerformerDeleteMutation();
  const {theme} = useAppTheme();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch, isRefreshing: isRefetching});

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.performerHelp())} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  /**
   * Confirm, then delete the profile and remove it from every cache it appears in.
   */
  const onDeleteProfile = (deletedPerformer: PerformerData) => {
    alertDeleteProfile(() => {
      performerDeleteMutation.mutate({performer: deletedPerformer});
    });
  };

  // A failed load must not read as "no profile", which would offer to create one.
  // The server returns an empty profile (no id) when the user hasn't made one yet.
  return (
    <LoadGateView
      data={performerData}
      error={error}
      refetch={refetch}
      errorMessage={'Unable to load your performer profile.'}>
      {performer => {
        const performerID = performer.header?.id;
        return (
          <AppView>
            <ScrollingContentView
              isStack={true}
              refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
              <FormSection title={'About'}>
                <Text>
                  This form lets you create a Shadow Performer Bio page for yourself without attaching it to an event.
                  This Bio page is not publicly linked to your Twitarr user. The TwitarrTeam can attach it to the events
                  you'll be running so that people thinking of attending know a bit about you.
                </Text>
              </FormSection>
              <FormSection title={'Your Profile'}>
                {performerID ? (
                  <>
                    <PrimaryActionButton
                      testID={'viewEditPerformerProfile-button'}
                      buttonText={'View/Edit Performer Profile'}
                      buttonColor={theme.colors.twitarrPositiveButton}
                      onPress={() => openPath(AppPaths.performer(performerID))}
                      disabled={performerDeleteMutation.isPending}
                    />
                    <PrimaryActionButton
                      testID={'deletePerformerProfile-button'}
                      buttonText={'Delete Performer Profile'}
                      buttonColor={theme.colors.twitarrNegativeButton}
                      onPress={() => onDeleteProfile(performer)}
                      disabled={performerDeleteMutation.isPending}
                      isLoading={performerDeleteMutation.isPending}
                    />
                  </>
                ) : (
                  <>
                    <Text>You have not created a Performer Profile.</Text>
                    <PrimaryActionButton
                      testID={'createProfile-button'}
                      buttonText={'Create Profile'}
                      buttonColor={theme.colors.twitarrPositiveButton}
                      onPress={() => openPath(AppPaths.performerCreate({performerType: 'shadow'}))}
                    />
                  </>
                )}
              </FormSection>
            </ScrollingContentView>
          </AppView>
        );
      }}
    </LoadGateView>
  );
};
