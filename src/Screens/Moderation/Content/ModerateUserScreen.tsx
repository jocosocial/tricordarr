import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect} from 'react';

import {ModeratorReportFAB} from '#src/Components/Buttons/FloatingActionButtons/ModeratorReportFAB';
import {useModerationHeaderButtons} from '#src/Components/Buttons/HeaderButtons/ModerationHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {UserListItem} from '#src/Components/Lists/Items/User/UserListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ModerationContentAuthorSectionView} from '#src/Components/Views/Moderation/Content/ModerationContentAuthorSectionView';
import {ModerationContentLayoutView} from '#src/Components/Views/Moderation/Content/ModerationContentLayoutView';
import {ModerationUserAccessSectionView} from '#src/Components/Views/Moderation/Content/ModerationUserAccessSectionView';
import {ModerationUserAlternateAccountsSectionView} from '#src/Components/Views/Moderation/Content/ModerationUserAlternateAccountsSectionView';
import {ModerationReportsSection} from '#src/Components/Views/Moderation/ModerationReportsSection';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {AppIcons} from '#src/Enums/Icons';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useModerationContentActions} from '#src/Hooks/Moderation/useModerationContentActions';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useOpenUserContent} from '#src/Hooks/User/useOpenUserContent';
import {AppPaths} from '#src/Libraries/AppPaths';
import {ShareContentType} from '#src/Libraries/Sharing';
import {
  type CommonStackComponents,
  type CommonStackParamList,
  useCommonStack,
} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {getUserModerationCacheKeys} from '#src/Queries/Moderation/ModerationCacheKeys';
import {useUserModerationQuery} from '#src/Queries/Moderation/ModerationQueries';
import {ModeratorFeatureScreen} from '#src/Screens/Checkpoint/ModeratorFeatureScreen';

type Props = NativeStackScreenProps<CommonStackParamList, typeof CommonStackComponents.moderateUserScreen>;

const ModerateUserScreenInner = ({route}: Props) => {
  const {id} = route.params;
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const openUserContent = useOpenUserContent();
  const {data, refetch, isLoading} = useUserModerationQuery(id);
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const actions = useModerationContentActions(getUserModerationCacheKeys(id));
  const getNavButtons = useModerationHeaderButtons({
    contentType: ShareContentType.user,
    contentID: id,
    contentIcon: AppIcons.user,
    moderateType: ShareContentType.userModerate,
    moderateID: id,
  });

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  if (isLoading || !data) {
    return (
      <AppView>
        <LoadingView refreshing={refreshing} onRefresh={onRefresh} />
      </AppView>
    );
  }

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        overScroll={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <ModerationContentLayoutView
          content={
            <RowGroup title={'Content'}>
              <UserListItem
                userHeader={data.header}
                onPress={() => openPath(AppPaths.userProfile(data.header.userID))}
              />
            </RowGroup>
          }
          actions={
            <ModerationUserAccessSectionView
              user={data.header}
              accessLevel={data.accessLevel}
              tempQuarantineEndTime={data.tempQuarantineEndTime}
              testIDPrefix={'userModerate'}
            />
          }
          history={<ModerationUserAlternateAccountsSectionView accounts={data.subAccounts} />}
          reports={<ModerationReportsSection reports={data.reports} />}
          author={
            <ModerationContentAuthorSectionView>
              <NavigationListItem
                title={'All Forum Threads'}
                description={'View all forums by this user.'}
                onPress={() => openUserContent('forumThreads', data.header)}
              />
              <NavigationListItem
                title={'All Photostream'}
                description={'View all photostream photos by this user.'}
                onPress={() => openUserContent('photostream', data.header)}
              />
              <NavigationListItem
                title={'All Forum Posts'}
                description={'View all forum posts by this user.'}
                onPress={() => openUserContent('forumPosts', data.header)}
              />
            </ModerationContentAuthorSectionView>
          }
        />
      </ScrollingContentView>
      <ModeratorReportFAB
        reports={data.reports}
        testIDPrefix={'userModerate'}
        onHandleAll={() => actions.handleAll(data.reports)}
        onCloseAll={() => actions.closeAll(data.reports)}
      />
    </AppView>
  );
};

export const ModerateUserScreen = (props: Props) => {
  return (
    <ModeratorFeatureScreen>
      <ModerateUserScreenInner {...props} />
    </ModeratorFeatureScreen>
  );
};
