import React, {type ReactNode} from 'react';
import {StyleSheet, View} from 'react-native';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {EventPerformerListItem} from '#src/Components/Lists/Items/Event/EventPerformerListItem';
import {EventPhotographerListItem} from '#src/Components/Lists/Items/Event/EventPhotographerListItem';
import {UserChipsListItem} from '#src/Components/Lists/Items/User/UserChipsListItem';
import {GroupContentRow, RowGroup} from '#src/Components/Lists/RowGroup';
import {EventLocationActionsMenu} from '#src/Components/Menus/Events/EventLocationActionsMenu';
import {ContentText} from '#src/Components/Text/ContentText';
import {getUserBylineString} from '#src/Components/Text/Tags/UserBylineTag';
import {AppView} from '#src/Components/Views/AppView';
import {ColumnsView} from '#src/Components/Views/Content/ColumnsView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {FezCanceledView} from '#src/Components/Views/Static/FezCanceledView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {FezType} from '#src/Enums/FezType';
import {AppIcons} from '#src/Enums/Icons';
import {AgeRatingHelpers} from '#src/Helpers/Enums/AgeRatingHelpers';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {FezVisibilityHelpers} from '#src/Helpers/Enums/FezVisibilityHelpers';
import {getParticipantLabel} from '#src/Hooks/Fez/useFezData';
import {useFezMembershipButton} from '#src/Hooks/Fez/useFezMembershipButton';
import {usePageSpace} from '#src/Hooks/Layout/usePageSpace';
import {useCalcCruiseDayTime} from '#src/Hooks/Time/useCalcCruiseDayTime';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getDurationString} from '#src/Libraries/DateTime';
import type {ColumnsPreset} from '#src/Libraries/Layout/LayoutPresets';
import type {EventData, FezData} from '#src/Structs/ControllerStructs';

interface Props {
  refreshing?: boolean;
  onRefresh?: () => void;
  eventData?: FezData | EventData;
  /** Shows an LFG's Participation row, for people who may see who is in it. */
  showParticipation?: boolean;
  /**
   * When true, Location uses the long-press room menu (Events In This Room).
   */
  showLocationActions?: boolean;
  /** The proportions of the two columns, where the page has room for them. */
  columnsPreset?: ColumnsPreset;
  /** A floating action button over the content, which then gets room to scroll clear of it. */
  fab?: ReactNode;
}

/**
 * The details of an event, LFG or personal event, shared by the screens that show one. Where the page has room for
 * columns (a whole page on a tablet, not the schedule's side pane), the details sit beside the description and the
 * people.
 */
export const ScheduleItemScreenBase = ({
  refreshing = false,
  onRefresh,
  eventData,
  showParticipation = false,
  showLocationActions = false,
  columnsPreset = 'sidebar',
  fab,
}: Props) => {
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const {appConfig} = useConfig();
  const {preRegistrationMode} = usePreRegistration();
  const calcDayTime = useCalcCruiseDayTime();
  const {pageSpace, onLayout} = usePageSpace();
  const membershipButton = useFezMembershipButton(eventData && 'fezID' in eventData ? eventData : undefined);

  const styles = StyleSheet.create({
    cancelContainer: {
      ...commonStyles.displayFlex,
      ...commonStyles.flexColumn,
    },
  });

  const handleLocation = () => {
    if (!eventData) {
      return;
    }
    openPath(AppPaths.map({location: eventData.location}));
  };

  if (!eventData) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  /** The long text of the item: an event's description or an LFG's info. Empty when there is none. */
  const getDescriptionText = () => {
    const text = 'fezID' in eventData ? eventData.info : 'eventID' in eventData ? eventData.description : undefined;
    return text?.trim() ? text : undefined;
  };

  const detailRows: ReactNode[] = [];
  const peopleRows: ReactNode[] = [];
  const description = getDescriptionText();

  detailRows.push(
    <DataFieldListItem key={'title'} icon={AppIcons.events} description={eventData.title} title={'Title'} />,
    <DataFieldListItem
      key={'date'}
      icon={AppIcons.time}
      description={getDurationString(
        eventData.startTime,
        eventData.endTime,
        eventData.timeZoneID,
        true,
        appConfig.schedule.timeZoneLabelMode,
      )}
      title={'Date'}
    />,
    showLocationActions && 'eventID' in eventData ? (
      <EventLocationActionsMenu
        key={'location'}
        location={eventData.location}
        cruiseDay={calcDayTime(new Date(eventData.startTime)).cruiseDay}
        onPress={handleLocation}
      />
    ) : (
      <DataFieldListItem
        key={'location'}
        icon={AppIcons.map}
        description={eventData.location}
        title={'Location'}
        onPress={handleLocation}
        chevron={true}
      />
    ),
  );

  if ('eventID' in eventData) {
    detailRows.push(
      <DataFieldListItem key={'type'} icon={AppIcons.type} description={eventData.eventType} title={'Type'} />,
    );
    if (eventData.ageRating) {
      detailRows.push(
        <DataFieldListItem
          key={'ageRating'}
          icon={AppIcons.ageRating}
          description={AgeRatingHelpers.getLabel(eventData.ageRating)}
          title={'Age Rating'}
        />,
      );
    }
    if (eventData.performers.length !== 0) {
      peopleRows.push(<EventPerformerListItem key={'performers'} performers={eventData.performers} />);
    }
    if (eventData.shutternautData?.photographers && eventData.shutternautData.photographers.length !== 0) {
      peopleRows.push(
        <EventPhotographerListItem key={'photographers'} photographers={eventData.shutternautData.photographers} />,
      );
    }
  }

  if ('fezID' in eventData) {
    detailRows.push(
      <DataFieldListItem
        key={'type'}
        icon={AppIcons.type}
        description={FezTypeHelpers.getLabel(eventData.fezType)}
        title={'Type'}
      />,
    );
    if (FezVisibilityHelpers.isMeaningful(eventData.fezType) && FezVisibilityHelpers.getLabel(eventData.visibility)) {
      detailRows.push(
        <DataFieldListItem
          key={'visibility'}
          icon={AppIcons.hide}
          description={FezVisibilityHelpers.getLabel(eventData.visibility)}
          title={'Visibility'}
        />,
      );
    }
    // Only members and moderators are told who is in it.
    if (eventData.fezType === FezType.privateEvent && eventData.members) {
      peopleRows.push(
        <UserChipsListItem
          key={'participants'}
          users={eventData.members.participants}
          title={'Participants'}
          // Participant management isn't available to pre-registration users.
          onPress={preRegistrationMode ? undefined : () => openPath(AppPaths.lfgParticipation(eventData.fezID))}
        />,
      );
    }
    if (FezTypeHelpers.isLFGType(eventData.fezType) && showParticipation) {
      peopleRows.push(
        <DataFieldListItem
          key={'participation'}
          icon={AppIcons.group}
          description={getParticipantLabel(eventData)}
          title={'Participation'}
          chevron={true}
          onPress={() => openPath(AppPaths.lfgParticipation(eventData.fezID))}
        />,
      );
    }
    if (eventData.fezType !== FezType.personalEvent) {
      peopleRows.push(
        <DataFieldListItem
          key={'hostedBy'}
          title={'Hosted By'}
          icon={AppIcons.user}
          chevron={true}
          onPress={() => openPath(AppPaths.userProfile(eventData.owner.userID))}
          description={getUserBylineString(eventData.owner, true, true)}
        />,
      );
    }
  }

  // Last, so joining or leaving comes after seeing who is in it.
  if (membershipButton) {
    peopleRows.push(
      <GroupContentRow key={'membership'}>
        <PrimaryActionButton {...membershipButton} />
      </GroupContentRow>,
    );
  }

  // The when, where and what, with the rows that act on them, which take the left column.
  const details = detailRows.length > 0 && <RowGroup>{detailRows}</RowGroup>;
  // What it is about and who is in it, which take the right column.
  const about =
    description || peopleRows.length > 0 ? (
      <>
        {description ? (
          <RowGroup title={'Description'}>
            <GroupContentRow>
              <ContentText text={description} />
            </GroupContentRow>
          </RowGroup>
        ) : null}
        {peopleRows.length > 0 && <RowGroup title={'People'}>{peopleRows}</RowGroup>}
      </>
    ) : null;

  // Details beside an empty column would only be squeezed.
  const inColumns = pageSpace === 'columns' && !!about;

  // The page is measured outside the scroll view, whose content column is capped, so the width that decides columns
  // doesn't depend on the cap it then chooses. Columns use the whole page; one column keeps the reading width.
  return (
    <AppView contentWidth={inColumns ? 'full' : 'reading'}>
      {'fezID' in eventData && eventData.cancelled && (
        <View style={styles.cancelContainer}>
          <FezCanceledView fezType={eventData.fezType} />
        </View>
      )}
      <View style={commonStyles.flex} onLayout={onLayout}>
        <ScrollingContentView
          isStack={true}
          overScroll={!!fab}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
          {inColumns ? (
            <ColumnsView preset={columnsPreset} columns={[details, about]} />
          ) : (
            <>
              {details}
              {about}
            </>
          )}
        </ScrollingContentView>
      </View>
      {fab}
    </AppView>
  );
};
