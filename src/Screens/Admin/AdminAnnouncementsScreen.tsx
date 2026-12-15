import type {StackScreenProps} from '@react-navigation/stack';
import React, {useEffect} from 'react';
import {Text} from 'react-native-paper';

import {BaseFAB} from '#src/Components/Buttons/FloatingActionButtons/BaseFAB';
import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {AnnouncementCard} from '#src/Components/Cards/MainScreen/AnnouncementCard';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAnnouncementCacheReducer} from '#src/Hooks/Admin/useAnnouncementCacheReducer';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useAnnouncementsQuery} from '#src/Queries/Alert/AnnouncementQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.adminAnnouncementsScreen>;

export const AdminAnnouncementsScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminAnnouncementsScreenInner {...props} />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

/**
 * Lists all announcements as the same cards shown on Today, including inactive/deleted ones.
 */
const AdminAnnouncementsScreenInner = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const {data, refetch, isLoading} = useAnnouncementsQuery({}, true);
  const {primeAnnouncement} = useAnnouncementCacheReducer();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const {commonStyles} = useStyles();
  const getNavButtons = useAdminHeaderButtons(CommonStackComponents.announcementHelpScreen);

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
        overScroll={true}
        style={commonStyles.paddingTopSmall}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {!data?.length && (
          <PaddedContentView padTop={true}>
            <Text>No announcements.</Text>
          </PaddedContentView>
        )}
        {data?.map(announcement => (
          <PaddedContentView key={announcement.id}>
            <AnnouncementCard
              announcement={announcement}
              onPress={() => {
                primeAnnouncement(announcement);
                openPath(AppPaths.adminAnnouncementEdit(announcement.id));
              }}
            />
          </PaddedContentView>
        ))}
      </ScrollingContentView>
      <BaseFAB
        testID={'announcementCreate-fab'}
        label={'New Announcement'}
        onPress={() => openPath(AppPaths.adminAnnouncementCreate())}
      />
    </AppView>
  );
};
