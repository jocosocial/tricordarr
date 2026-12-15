import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect} from 'react';
import {View} from 'react-native';
import {Divider} from 'react-native-paper';

import {CommunitySupportFAB} from '#src/Components/Buttons/FloatingActionButtons/CommunitySupportFAB';
import {useCommunitySupportHelpHeaderButtons} from '#src/Components/Buttons/HeaderButtons/CommunitySupportHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {PrivilegedUserAccounts} from '#src/Enums/UserAccessLevel';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {
  CommonStackComponents,
  type CommonStackParamList,
  useCommonStack,
} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';
import {CommunitySupportFeatureScreen} from '#src/Screens/Checkpoint/CommunitySupportFeatureScreen';

type Props = NativeStackScreenProps<CommonStackParamList, typeof CommonStackComponents.communitySupportHomeScreen>;

/**
 * Hub for the Community Support team: filing and reviewing reports, the team log, and the shared
 * @CommunitySupport mailbox.
 */
const CommunitySupportHomeScreenInner = () => {
  const openPath = useOpenPath();
  const navigation = useCommonStack();
  const {data, refetch} = useUserNotificationDataQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const getNavButtons = useCommunitySupportHelpHeaderButtons();

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const communitySupportData = data?.communitySupportData;

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        overScroll={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View>
          <Divider bold={true} />
          <ListSection>
            <NavigationListItem
              title={'Reports'}
              description={'Review reports, change their status, and discuss them.'}
              navComponent={CommonStackComponents.communitySupportReportsScreen}
              unreadCount={communitySupportData?.openReportCount}
            />
            <NavigationListItem
              title={'Log'}
              description={'Everything the team has done with reports.'}
              navComponent={CommonStackComponents.communitySupportActionLogScreen}
            />
            <NavigationListItem
              title={'Seamail to @CommunitySupport'}
              description={'Seamails where @CommunitySupport is a participant.'}
              navComponent={CommonStackComponents.seamailListScreen}
              params={{asPrivilegedUser: PrivilegedUserAccounts.CommunitySupport, noDrawer: true}}
              unreadCount={communitySupportData?.newSeamailMessageCount}
            />
            <NavigationListItem
              title={'Forum Mentions of @CommunitySupport'}
              description={'Forum posts that mention @CommunitySupport.'}
              onPress={() =>
                openPath(AppPaths.forumPostMentions({asPrivilegedUser: PrivilegedUserAccounts.CommunitySupport}))
              }
              unreadCount={communitySupportData?.newForumMentionCount}
            />
          </ListSection>
        </View>
      </ScrollingContentView>
      <CommunitySupportFAB />
    </AppView>
  );
};

export const CommunitySupportHomeScreen = (_props: Props) => {
  return (
    <CommunitySupportFeatureScreen>
      <CommunitySupportHomeScreenInner />
    </CommunitySupportFeatureScreen>
  );
};
