import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';

import {EventFABGroup} from '#src/Components/Buttons/FloatingActionButtons/EventFABGroup';
import {HeaderFavoriteButton} from '#src/Components/Buttons/HeaderButtons/HeaderFavoriteButton';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {EventScreenActionsMenu} from '#src/Components/Menus/Events/EventScreenActionsMenu';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useEventFavoriteMutation} from '#src/Queries/Events/EventFavoriteMutations';
import {useEventQuery} from '#src/Queries/Events/EventQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {ScheduleItemScreenBase} from '#src/Screens/Schedule/ScheduleItemScreenBase';
import type {EventData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.eventScreen>;

export const EventScreen = (props: Props) => {
  return (
    <DisabledFeatureScreen feature={SwiftarrFeature.schedule} urlPath={`/events/${props.route.params.eventID}`}>
      <EventScreenInner {...props} />
    </DisabledFeatureScreen>
  );
};

const EventScreenInner = ({navigation, route}: Props) => {
  const {data: eventData, refetch} = useEventQuery({
    eventID: route.params.eventID,
  });
  const {isLoggedIn} = useSession();
  const eventFavoriteMutation = useEventFavoriteMutation();

  const handleFavorite = useCallback(
    (event: EventData) => {
      // The mutation hook applies the optimistic update, rolls it back on error and refreshes the
      // notification data.
      eventFavoriteMutation.mutate({
        event,
        action: event.isFavorite ? 'unfavorite' : 'favorite',
      });
    },
    [eventFavoriteMutation],
  );

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons left>
          {eventData && (
            <>
              {isLoggedIn && (
                <HeaderFavoriteButton isFavorite={eventData.isFavorite} onPress={() => handleFavorite(eventData)} />
              )}
              <EventScreenActionsMenu event={eventData} />
            </>
          )}
        </MaterialHeaderButtons>
      </View>
    );
  }, [eventData, handleFavorite, isLoggedIn]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  return (
    <ScheduleItemScreenBase
      eventData={eventData}
      onRefresh={refetch}
      showLocationActions={true}
      columnsPreset={'equal'}
      fab={eventData && <EventFABGroup event={eventData} />}
    />
  );
};
