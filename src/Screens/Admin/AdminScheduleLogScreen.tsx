import type {StackScreenProps} from '@react-navigation/stack';
import React, {useEffect} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {
  type CommonStackComponents,
  type CommonStackParamList,
  useCommonStack,
} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useScheduleLogEntryQuery} from '#src/Queries/Admin/ScheduleQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {EventData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.adminScheduleLogScreen>;

const EventChangeList = ({title, events}: {title: string; events: EventData[]}) => {
  if (!events.length) {
    return null;
  }
  return (
    <>
      <ListSection>
        <ListSubheader>{`${title} (${events.length})`}</ListSubheader>
      </ListSection>
      {events.map(event => (
        <DataFieldListItem
          key={event.eventID}
          title={event.title}
          description={`${event.location} · ${new Date(event.startTime).toLocaleString()}`}
        />
      ))}
    </>
  );
};

export const AdminScheduleLogScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminScheduleLogScreenInner {...props} />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminScheduleLogScreenInner = ({route}: Props) => {
  const navigation = useCommonStack();
  const {data, refetch, isLoading} = useScheduleLogEntryQuery({logID: route.params.logID});
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const getNavButtons = useAdminHeaderButtons();

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  if (isLoading && !data) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <EventChangeList title={'Created'} events={data?.createdEvents ?? []} />
        <EventChangeList title={'Deleted'} events={data?.deletedEvents ?? []} />
        <EventChangeList title={'Time Changes'} events={data?.timeChangeEvents ?? []} />
        <EventChangeList title={'Location Changes'} events={data?.locationChangeEvents ?? []} />
        <EventChangeList title={'Minor Changes'} events={data?.minorChangeEvents ?? []} />
      </ScrollingContentView>
    </AppView>
  );
};
