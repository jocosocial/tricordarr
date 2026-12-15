import pluralize from 'pluralize';
import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {ScheduleItemStatusBadge} from '#src/Components/Badges/ScheduleItemStatusBadge';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {EventPerformerListItem} from '#src/Components/Lists/Items/Event/EventPerformerListItem';
import {EventPhotographerListItem} from '#src/Components/Lists/Items/Event/EventPhotographerListItem';
import {UserChipsListItem} from '#src/Components/Lists/Items/User/UserChipsListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {EventLocationActionsMenu} from '#src/Components/Menus/Events/EventLocationActionsMenu';
import {ContentText} from '#src/Components/Text/ContentText';
import {getUserBylineString} from '#src/Components/Text/Tags/UserBylineTag';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LFGMembershipView} from '#src/Components/Views/Schedule/LFGMembershipView';
import {FezCanceledView} from '#src/Components/Views/Static/FezCanceledView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {TimezoneWarningView} from '#src/Components/Views/Warnings/TimezoneWarningView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {FezType} from '#src/Enums/FezType';
import {AppIcons} from '#src/Enums/Icons';
import {AgeRatingHelpers} from '#src/Helpers/Enums/AgeRatingHelpers';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {FezVisibilityHelpers} from '#src/Helpers/Enums/FezVisibilityHelpers';
import {getParticipantLabel} from '#src/Hooks/Fez/useFezData';
import {useCalcCruiseDayTime} from '#src/Hooks/Time/useCalcCruiseDayTime';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getDurationString} from '#src/Libraries/DateTime';
import {unreadCount as unreadPostCount} from '#src/Libraries/UnreadCounts';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {EventData, FezData} from '#src/Structs/ControllerStructs';

interface Props {
  refreshing?: boolean;
  onRefresh?: () => void;
  eventData?: FezData | EventData;
  showLfgChat?: boolean;
  initialReadCount?: number;
  /**
   * When true, Location uses the long-press room menu (Events In This Room).
   */
  showLocationActions?: boolean;
}

/**
 * The details of an event or personal event, shared by the screens that show one.
 */
export const ScheduleItemScreenBase = ({
  refreshing = false,
  onRefresh,
  eventData,
  showLfgChat = false,
  initialReadCount,
  showLocationActions = false,
}: Props) => {
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const {appConfig} = useConfig();
  const {preRegistrationMode} = usePreRegistration();
  const calcDayTime = useCalcCruiseDayTime();

  const styles = StyleSheet.create({
    cancelContainer: {
      ...commonStyles.displayFlex,
      ...commonStyles.flexColumn,
    },
    badgeContainer: {
      ...commonStyles.marginLeftSmall,
    },
    chatCountContainer: {
      ...commonStyles.flexRow,
    },
  });

  const handleLocation = () => {
    if (!eventData) {
      return;
    }
    navigation.push(CommonStackComponents.mapScreen, {
      location: eventData.location,
    });
  };

  const getChatDescription = () => {
    if (!eventData || !('fezID' in eventData) || !eventData.members) {
      return;
    }
    const readCountForBadge = initialReadCount ?? eventData.members.readCount;
    const unreadCount = unreadPostCount(eventData.members.postCount, readCountForBadge);
    return (
      <View style={styles.chatCountContainer}>
        <Text>
          {eventData.members.postCount} {pluralize('post', eventData.members.postCount)}
        </Text>
        {eventData.members?.isMuted ? (
          <View style={styles.badgeContainer}>
            <ScheduleItemStatusBadge status={'Muted'} />
          </View>
        ) : unreadCount !== 0 ? (
          <View style={styles.badgeContainer}>
            <ScheduleItemStatusBadge status={`${unreadCount} new`} />
          </View>
        ) : null}
      </View>
    );
  };

  if (!eventData) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  const getInfoContent = () => {
    if ('fezID' in eventData) {
      return <ContentText text={eventData.info} />;
    } else if ('eventID' in eventData) {
      return <ContentText text={eventData.description} />;
    }
    return null;
  };

  return (
    <AppView>
      <TimezoneWarningView />
      {'fezID' in eventData && eventData.cancelled && (
        <View style={styles.cancelContainer}>
          <FezCanceledView fezType={eventData.fezType} />
        </View>
      )}
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {eventData && (
          <PaddedContentView padSides={false}>
            <ListSection>
              <DataFieldListItem icon={AppIcons.events} description={eventData.title} title={'Title'} />
              <DataFieldListItem
                icon={AppIcons.time}
                description={getDurationString(
                  eventData.startTime,
                  eventData.endTime,
                  eventData.timeZoneID,
                  true,
                  appConfig.schedule.timeZoneLabelMode,
                )}
                title={'Date'}
              />
              {showLocationActions && 'eventID' in eventData ? (
                <EventLocationActionsMenu
                  location={eventData.location}
                  cruiseDay={calcDayTime(new Date(eventData.startTime)).cruiseDay}
                  onPress={handleLocation}
                />
              ) : (
                <DataFieldListItem
                  icon={AppIcons.map}
                  description={eventData.location}
                  title={'Location'}
                  onPress={handleLocation}
                />
              )}
              {'eventID' in eventData && (
                <>
                  <DataFieldListItem icon={AppIcons.type} description={eventData.eventType} title={'Type'} />
                  {eventData.ageRating && (
                    <DataFieldListItem
                      icon={AppIcons.ageRating}
                      description={AgeRatingHelpers.getLabel(eventData.ageRating)}
                      title={'Age Rating'}
                    />
                  )}
                  {eventData.description && (
                    <DataFieldListItem icon={AppIcons.description} description={getInfoContent} title={'Description'} />
                  )}
                  {eventData.performers.length !== 0 && <EventPerformerListItem performers={eventData.performers} />}
                  {eventData.shutternautData?.photographers && eventData.shutternautData.photographers.length !== 0 && (
                    <EventPhotographerListItem photographers={eventData.shutternautData.photographers} />
                  )}
                </>
              )}
              {'fezID' in eventData && (
                <>
                  {FezTypeHelpers.isLFGType(eventData.fezType) ||
                    (eventData.fezType === FezType.privateEvent && (
                      <DataFieldListItem
                        icon={AppIcons.user}
                        description={getUserBylineString(eventData.owner, true, true)}
                        title={'Owner'}
                        onPress={() =>
                          navigation.push(CommonStackComponents.userProfileScreen, {userID: eventData.owner.userID})
                        }
                      />
                    ))}
                  {showLfgChat && (
                    <DataFieldListItem
                      icon={AppIcons.chat}
                      description={getChatDescription}
                      title={'Chat'}
                      onPress={() =>
                        openPath(AppPaths.fezChat(eventData.fezID, eventData.fezType, {initialReadCount}), {
                          mode: 'popToOrPush',
                        })
                      }
                    />
                  )}
                  <DataFieldListItem icon={AppIcons.description} description={getInfoContent} title={'Description'} />
                  {eventData.fezType === FezType.privateEvent && (
                    <UserChipsListItem
                      users={eventData.members?.participants}
                      title={'Participants'}
                      // Participant management isn't available to pre-registration users.
                      onPress={
                        preRegistrationMode ? undefined : () => openPath(AppPaths.lfgParticipation(eventData.fezID))
                      }
                    />
                  )}
                  {FezTypeHelpers.isLFGType(eventData.fezType) && showLfgChat && (
                    <DataFieldListItem
                      icon={AppIcons.group}
                      description={getParticipantLabel(eventData)}
                      title={'Participation'}
                      onPress={() => openPath(AppPaths.lfgParticipation(eventData.fezID))}
                    />
                  )}
                  <DataFieldListItem
                    icon={AppIcons.type}
                    description={FezTypeHelpers.getLabel(eventData.fezType)}
                    title={'Type'}
                  />
                  {FezVisibilityHelpers.isMeaningful(eventData.fezType) &&
                    FezVisibilityHelpers.getLabel(eventData.visibility) && (
                      <DataFieldListItem
                        icon={AppIcons.hide}
                        description={FezVisibilityHelpers.getLabel(eventData.visibility)}
                        title={'Visibility'}
                      />
                    )}
                  {eventData.fezType !== FezType.personalEvent && (
                    <DataFieldListItem
                      title={'Hosted By'}
                      icon={AppIcons.user}
                      onPress={() =>
                        navigation.push(CommonStackComponents.userProfileScreen, {
                          userID: eventData.owner.userID,
                        })
                      }
                      description={getUserBylineString(eventData.owner, true, true)}
                    />
                  )}
                </>
              )}
            </ListSection>
          </PaddedContentView>
        )}
      </ScrollingContentView>
      {'fezID' in eventData && <LFGMembershipView lfg={eventData} />}
    </AppView>
  );
};
