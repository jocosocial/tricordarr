import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback} from 'react';
import {Text} from 'react-native-paper';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {PerformerProfileWarningView} from '#src/Components/Views/Warnings/PerformerProfileWarningView';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {alertDeleteProfile} from '#src/Libraries/Alerts/PerformerAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useEventQuery} from '#src/Queries/Events/EventQueries';
import {
  usePerformerDeleteForEventMutation,
  usePerformerDeleteMutation,
  usePerformerUpsertMutation,
} from '#src/Queries/Performer/PerformerMutations';
import {usePerformerSelfQuery} from '#src/Queries/Performer/PerformerQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.eventAddPerformerScreen>;

export const EventAddPerformerScreen = (props: Props) => {
  return (
    <DisabledFeatureScreen feature={SwiftarrFeature.performers} urlPath={'/performers'}>
      <EventAddPerformerScreenInner {...props} />
    </DisabledFeatureScreen>
  );
};

const EventAddPerformerScreenInner = ({route}: Props) => {
  const openPath = useOpenPath();
  const {data: performerData, refetch: refetchPerformer, isLoading: isLoadingPerformer} = usePerformerSelfQuery();
  const {
    data: eventData,
    refetch: refetchEvent,
    isLoading: isLoadingEvent,
  } = useEventQuery({eventID: route.params.eventID});

  const performerCreateMutation = usePerformerUpsertMutation();
  const performerRemoveMutation = usePerformerDeleteForEventMutation();
  const performerDeleteMutation = usePerformerDeleteMutation();
  const {theme} = useAppTheme();

  const {refreshing, onRefresh} = useRefresh({
    refresh: useCallback(async () => {
      await Promise.all([refetchEvent(), refetchPerformer()]);
    }, [refetchEvent, refetchPerformer]),
  });

  // const onRemove = () => {
  //   if (!performerData) {
  //     return;
  //   }
  //   performerRemoveMutation.mutate(
  //     {
  //       eventID: route.params.eventID,
  //     },
  //     {
  //       onSuccess: () => {
  //         removePerformerFromEvent(route.params.eventID, performerData.header.id);
  //       },
  //     },
  //   );
  // };

  const onDeleteProfile = () => {
    if (!performerData) {
      return;
    }
    const deletedPerformer = performerData;
    alertDeleteProfile(() => {
      performerDeleteMutation.mutate({performer: deletedPerformer});
    });
  };

  const onAttach = () => {
    if (!performerData) {
      return;
    }
    performerCreateMutation.mutate({
      performerData: {
        ...performerData,
        name: performerData.header.name,
        eventUIDs: performerData.events.map(e => e.eventID),
        isOfficialPerformer: performerData.header.isOfficialPerformer,
        photo: {
          filename: performerData.header.photo,
        },
      },
      eventID: route.params.eventID,
    });
  };

  if (isLoadingPerformer || isLoadingEvent) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  const alreadyAttached = eventData?.performers.some(p => p.id === performerData?.header.id);
  const isMutating =
    performerCreateMutation.isPending || performerRemoveMutation.isPending || performerDeleteMutation.isPending;

  // Makes JSX+TypeScript happy
  const performerID = performerData?.header?.id;

  return (
    <AppView>
      <PerformerProfileWarningView />
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <PaddedContentView padTop={true}>
          <Text>
            This self-service form allows you, the organizer of a Shadow Event, to create a Bio page for yourself,
            attached to the event you'll be running. This Bio page is not publicly linked to your Twitarr user. The
            intent of this feature is to let people thinking of attending your session know a bit about you.
          </Text>
        </PaddedContentView>
        {performerID ? (
          <>
            <PaddedContentView>
              <PrimaryActionButton
                testID={'viewEditPerformerProfile-button'}
                buttonText={'View/Edit Performer Profile'}
                buttonColor={theme.colors.twitarrPositiveButton}
                onPress={() => {
                  openPath(AppPaths.performer(performerID, {eventID: route.params.eventID}));
                }}
                disabled={isMutating}
              />
            </PaddedContentView>
            <PaddedContentView>
              <PrimaryActionButton
                testID={'deletePerformerProfile-button'}
                buttonText={'Delete Performer Profile'}
                buttonColor={theme.colors.twitarrNegativeButton}
                onPress={onDeleteProfile}
                disabled={isMutating}
              />
            </PaddedContentView>
            <ListSubheader>Attach to Event</ListSubheader>
            <PaddedContentView padTop={true}>
              {alreadyAttached ? (
                <Text>
                  Your profile is already attached to this event. To detach it you must delete your performer profile
                  and recreate it.
                </Text>
              ) : (
                <Text>Your profile is not associated with the event.</Text>
              )}
            </PaddedContentView>
            <PaddedContentView>
              {!alreadyAttached && (
                <PrimaryActionButton
                  testID={'attachtoEvent-button'}
                  buttonText={'Attach to Event'}
                  buttonColor={theme.colors.twitarrNeutralButton}
                  onPress={onAttach}
                  disabled={isMutating}
                />
              )}
            </PaddedContentView>
          </>
        ) : (
          <>
            <PaddedContentView>
              <Text>You have not created a Performer Profile. You must do this first.</Text>
            </PaddedContentView>
            <PaddedContentView>
              <PrimaryActionButton
                testID={'createProfile-button'}
                buttonText={'Create Profile'}
                buttonColor={theme.colors.twitarrPositiveButton}
                onPress={() =>
                  openPath(AppPaths.performerCreate({performerType: 'shadow', eventID: route.params.eventID}))
                }
                disabled={isMutating}
              />
            </PaddedContentView>
          </>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
