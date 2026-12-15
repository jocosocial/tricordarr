import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useState} from 'react';
import {View} from 'react-native';
import {Text} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {ForumThreadList} from '#src/Components/Lists/Forums/ForumThreadList';
import {getUserBylineString} from '#src/Components/Text/Tags/UserBylineTag';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {AppPaths} from '#src/Libraries/AppPaths';
import {ForumUserParamsSchema} from '#src/Navigation/RouteParams/ForumRouteParams';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useForumSearchQuery} from '#src/Queries/Forum/ForumThreadSearchQueries';
import {useUsersHeaderQuery} from '#src/Queries/Users/UsersQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {RouteParamsScreen} from '#src/Screens/Checkpoint/RouteParamsScreen';
import type {ForumListData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.forumThreadUserScreen>;

/**
 * The threads started by one user. Wraps the list in the route-params gate.
 */
export const ForumThreadUserScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpScreen={CommonStackComponents.forumHelpScreen}>
      <RouteParamsScreen
        schema={ForumUserParamsSchema}
        urlPath={`/forumpost/search?creatorid=${props.route.params.userID}`}>
        <DisabledFeatureScreen
          feature={SwiftarrFeature.forums}
          urlPath={`/forumpost/search?creatorid=${props.route.params.userID}`}>
          <ForumThreadUserScreenInner {...props} />
        </DisabledFeatureScreen>
      </RouteParamsScreen>
    </PreRegistrationScreen>
  );
};

/**
 * The list of a user's forums. The list loads from the `userID` alone; the user's header, from the cache the caller
 * seeded, only supplies the title, which appears once it is available.
 */
const ForumThreadUserScreenInner = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const params = useRouteParamsValue(ForumUserParamsSchema);
  const {data: user} = useUsersHeaderQuery(params.userID);
  const {
    data,
    refetch,
    hasPreviousPage,
    fetchPreviousPage,
    isFetchingPreviousPage,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isFetching,
  } = useForumSearchQuery({
    creatorid: [params.userID],
  });
  const [forumListData, setForumListData] = useState<ForumListData[]>([]);
  const {refreshing, setRefreshing, onRefresh} = useRefresh({
    refresh: refetch,
    isRefreshing: isFetching,
  });

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.forumHelp())} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const {handleLoadNext, handleLoadPrevious} = usePagination({
    fetchNextPage,
    fetchPreviousPage,
    hasNextPage,
    hasPreviousPage,
    isFetchingNextPage,
    isFetchingPreviousPage,
    setRefreshing,
  });

  useEffect(() => {
    if (data && data.pages) {
      setForumListData(data.pages.flatMap(p => p.forumThreads || []));
    }
  }, [data, setForumListData]);

  if (!data) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  if (forumListData.length === 0) {
    return (
      <AppView>
        <ScrollingContentView
          isStack={true}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
          <PaddedContentView padTop={true}>
            <Text>There aren't any forums created by this user.</Text>
          </PaddedContentView>
        </ScrollingContentView>
      </AppView>
    );
  }

  return (
    <AppView>
      {user && <ListTitleView title={getUserBylineString(user, false, true, 'Forums by')} />}
      <ForumThreadList
        forumListData={forumListData}
        handleLoadNext={handleLoadNext}
        handleLoadPrevious={handleLoadPrevious}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        hasNextPage={hasNextPage}
        hasPreviousPage={hasPreviousPage}
      />
    </AppView>
  );
};
