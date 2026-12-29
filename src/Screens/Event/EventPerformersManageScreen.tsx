import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {PerformerTypeButtons} from '#src/Components/Buttons/SegmentedButtons/PerformerTypeButtons';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import {EventPerformerActionListItem} from '#src/Components/Lists/Items/Event/EventPerformerActionListItem';
import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {GroupContentRow, RowGroup} from '#src/Components/Lists/RowGroup';
import {SearchBarBase} from '#src/Components/Search/SearchBarBase';
import {EventPerformerListItemSwipeable} from '#src/Components/Swipeables/EventPerformerListItemSwipeable';
import {AppView} from '#src/Components/Views/AppView';
import {ColumnsView} from '#src/Components/Views/Content/ColumnsView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {NoticeView} from '#src/Components/Views/Static/NoticeView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {EventType} from '#src/Enums/EventType';
import {AppIcons} from '#src/Enums/Icons';
import {usePageSpace} from '#src/Hooks/Layout/usePageSpace';
import {usePerformerSearch} from '#src/Hooks/Performer/usePerformerSearch';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getDurationString} from '#src/Libraries/DateTime';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useEventQuery} from '#src/Queries/Events/EventQueries';
import {usePerformerEventLinkMutation} from '#src/Queries/Performer/PerformerMutations';
import type {PerformerType} from '#src/Queries/Performer/PerformerQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {EventData, PerformerHeaderData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.eventPerformersManageScreen>;

/**
 * TwitarrTeam: manually link performers (official or shadow) to an event and unlink them.
 * App equivalent of the site's `/admin/performer/event/:eventID` page.
 */
export const EventPerformersManageScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();

  return (
    <LoggedInScreen>
      <DisabledFeatureScreen
        feature={SwiftarrFeature.performers}
        urlPath={`/admin/performer/event/${props.route.params.eventID}`}>
        <NoAccessScreen hasAccess={hasTwitarrTeam}>
          <EventPerformersManageScreenInner {...props} />
        </NoAccessScreen>
      </DisabledFeatureScreen>
    </LoggedInScreen>
  );
};

const EventPerformersManageScreenInner = ({navigation, route}: Props) => {
  const openPath = useOpenPath();
  const {data: eventData, isLoading} = useEventQuery({eventID: route.params.eventID});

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

  if (isLoading || !eventData) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return <EventPerformersManageView eventData={eventData} />;
};

/**
 * The event and its linked performers, with the search for more of them beside it, or below it where the page has no room
 * for columns. The search state is held here, above both layouts, so rotating a tablet keeps the search.
 */
const EventPerformersManageView = ({eventData}: {eventData: EventData}) => {
  const openPath = useOpenPath();
  const {appConfig} = useConfig();
  const {commonStyles, styleDefaults} = useStyles();
  const {theme} = useAppTheme();
  const {pageSpace, onLayout} = usePageSpace();
  // Starts at the type that matches the event.
  const [performerType, setPerformerType] = useState<PerformerType>(
    eventData.eventType === EventType.shadow ? 'shadow' : 'official',
  );
  const search = usePerformerSearch(performerType);
  const linkMutation = usePerformerEventLinkMutation();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        // The margins of a RowGroup, so the notice lines up with the groups below it.
        notice: {
          ...commonStyles.marginHorizontalSmall,
          marginVertical: styleDefaults.marginSize / 2,
        },
        searchControls: {
          ...commonStyles.gapSmall,
        },
        linked: {
          ...commonStyles.flexRow,
          ...commonStyles.alignItemsCenter,
          ...commonStyles.gapSmall,
        },
      }),
    [commonStyles, styleDefaults.marginSize],
  );

  /** The button for a search result, or a note that the performer is already on the event. */
  const getLinkAction = (performer: PerformerHeaderData) => {
    const performerID = performer.id;
    if (!performerID) {
      return null;
    }
    if (eventData.performers.some(p => p.id === performerID)) {
      return (
        <View style={styles.linked}>
          <AppIcon icon={AppIcons.check} />
          <Text>Linked</Text>
        </View>
      );
    }
    return (
      <PrimaryActionButton
        testID={'eventPerformerLink-button'}
        accessibilityLabel={`Link ${performer.name}`}
        buttonText={'Link'}
        onPress={() =>
          linkMutation.mutate({performerID, eventID: eventData.eventID, header: performer, event: eventData})
        }
        disabled={linkMutation.isPending}
        isLoading={linkMutation.isPending && linkMutation.variables?.performerID === performerID}
      />
    );
  };

  const when = getDurationString(
    eventData.startTime,
    eventData.endTime,
    eventData.timeZoneID,
    true,
    appConfig.schedule.timeZoneLabelMode,
  );

  const linked = (
    <>
      <View style={styles.notice}>
        <NoticeView
          icon={AppIcons.error}
          message={'Only link or unlink performers in consultation with THO.'}
          backgroundColor={theme.colors.twitarrYellow}
          textColor={theme.colors.onTwitarrYellow}
          testID={'performerLinkConsult-notice'}
        />
      </View>
      <RowGroup>
        <NavigationListItem
          icon={AppIcons.events}
          title={eventData.title}
          wrapTitle={true}
          description={`${when}\n${eventData.location}`}
          onPress={() => openPath(AppPaths.event(eventData.eventID), {mode: 'popToOrPush'})}
        />
      </RowGroup>
      <RowGroup title={'Linked Performers'}>
        {eventData.performers.length === 0 && (
          <GroupContentRow>
            <Text>No performers are linked to this event.</Text>
          </GroupContentRow>
        )}
        {eventData.performers.map(performer => (
          <EventPerformerListItemSwipeable
            key={performer.id ?? performer.name}
            performer={performer}
            eventID={eventData.eventID}>
            <EventPerformerActionListItem performer={performer} />
          </EventPerformerListItemSwipeable>
        ))}
      </RowGroup>
    </>
  );

  const finder = (
    <RowGroup title={'Link a Performer'}>
      <GroupContentRow>
        <View style={styles.searchControls}>
          <PerformerTypeButtons performerType={performerType} setPerformerType={setPerformerType} />
          <SearchBarBase
            testID={'performerSearch-input'}
            placeholder={'Search Performers'}
            searchQuery={search.searchQuery}
            onSearch={search.onSearch}
            onChangeSearch={search.onChangeSearch}
            onClear={search.onClear}
            loading={search.isFetching && !search.isFetchingNextPage}
            flush={true}
          />
        </View>
      </GroupContentRow>
      {search.performers.length === 0 && (
        <GroupContentRow>
          <Text>
            {search.hasResults ? 'No performers match your search.' : 'Search for a performer by name to link them.'}
          </Text>
        </GroupContentRow>
      )}
      {search.performers.map(performer => (
        <EventPerformerActionListItem
          key={performer.id ?? performer.name}
          performer={performer}
          action={getLinkAction(performer)}
        />
      ))}
      {search.hasNextPage && (
        <GroupContentRow>
          <PrimaryActionButton
            testID={'performerSearchMore-button'}
            buttonText={'Show More'}
            onPress={search.loadNextPage}
            isLoading={search.isFetchingNextPage}
          />
        </GroupContentRow>
      )}
    </RowGroup>
  );

  const inColumns = pageSpace === 'columns';

  // Measured outside the scroll view, whose content column is capped, as in ScheduleItemScreenBase.
  return (
    <AppView contentWidth={inColumns ? 'full' : 'reading'}>
      <View style={commonStyles.flex} onLayout={onLayout}>
        <ScrollingContentView isStack={true} overScroll={true}>
          {inColumns ? (
            <ColumnsView preset={'equal'} columns={[linked, finder]} />
          ) : (
            <>
              {linked}
              {finder}
            </>
          )}
        </ScrollingContentView>
      </View>
    </AppView>
  );
};
