import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useCallback, useEffect} from 'react';
import {Text} from 'react-native-paper';

import {ModeratorReportFAB} from '#src/Components/Buttons/FloatingActionButtons/ModeratorReportFAB';
import {useModerationHeaderButtons} from '#src/Components/Buttons/HeaderButtons/ModerationHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {APIImage} from '#src/Components/Images/APIImage';
import {ModerationEditListItem} from '#src/Components/Lists/Items/Moderation/ModerationEditListItem';
import {GroupContentRow} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ModerationContentAuthorSectionView} from '#src/Components/Views/Moderation/Content/ModerationContentAuthorSectionView';
import {ModerationContentHistorySectionView} from '#src/Components/Views/Moderation/Content/ModerationContentHistorySectionView';
import {ModerationContentLayoutView} from '#src/Components/Views/Moderation/Content/ModerationContentLayoutView';
import {ModerationContentReportsSectionView} from '#src/Components/Views/Moderation/Content/ModerationContentReportsSectionView';
import {ModerationContentSectionView} from '#src/Components/Views/Moderation/Content/ModerationContentSectionView';
import {ModerationContentVisibilitySectionView} from '#src/Components/Views/Moderation/Content/ModerationContentVisibilitySectionView';
import {ModeratorEditUsernameButtonView} from '#src/Components/Views/Moderation/ModeratorEditUsernameButtonView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {UserProfileView} from '#src/Components/Views/UserProfileView';
import {AppIcons} from '#src/Enums/Icons';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useModerationContentActions} from '#src/Hooks/Moderation/useModerationContentActions';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {profilePublicDataFromUpload} from '#src/Libraries/Moderation/Content';
import {ShareContentType} from '#src/Libraries/Sharing';
import {
  type CommonStackComponents,
  type CommonStackParamList,
  useCommonStack,
} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {getProfileModerationCacheKeys} from '#src/Queries/Moderation/ModerationCacheKeys';
import {useProfileModerationQuery} from '#src/Queries/Moderation/ModerationQueries';
import {ModeratorFeatureScreen} from '#src/Screens/Checkpoint/ModeratorFeatureScreen';
import type {ProfileEditLogData} from '#src/Structs/ControllerStructs';

type Props = NativeStackScreenProps<CommonStackParamList, typeof CommonStackComponents.moderateProfileScreen>;

const ModerateProfileScreenInner = ({route}: Props) => {
  const {id} = route.params;
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const {data, refetch, isLoading} = useProfileModerationQuery(id);
  const {refreshing, setRefreshing, onRefresh} = useRefresh({refresh: refetch});
  const actions = useModerationContentActions(getProfileModerationCacheKeys(id));
  const getNavButtons = useModerationHeaderButtons({
    contentType: ShareContentType.user,
    contentID: id,
    contentIcon: AppIcons.user,
    moderateType: ShareContentType.profileModerate,
    moderateID: id,
  });

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  /**
   * Renders one previous profile field or image edit.
   */
  const renderEdit = useCallback((edit: ProfileEditLogData) => {
    return (
      <>
        {edit.profileData && edit.author && (
          <ModerationEditListItem
            author={edit.author}
            timestamp={edit.createdAt}
            text={[
              edit.profileData.displayName && `Display name: ${edit.profileData.displayName}`,
              edit.profileData.realName && `Real name: ${edit.profileData.realName}`,
              edit.profileData.homeLocation && `Home: ${edit.profileData.homeLocation}`,
              edit.profileData.roomNumber && `Cabin: ${edit.profileData.roomNumber}`,
              edit.profileData.message && `Message: ${edit.profileData.message}`,
              edit.profileData.about && `About: ${edit.profileData.about}`,
            ]
              .filter(Boolean)
              .join('\n')}
          />
        )}
        {edit.profileImage && <APIImage path={edit.profileImage} />}
        {!edit.profileData && !edit.profileImage && edit.author && (
          <ModerationEditListItem
            author={edit.author}
            timestamp={edit.createdAt}
            text={'Profile image or fields changed.'}
          />
        )}
      </>
    );
  }, []);

  if (isLoading || !data) {
    return (
      <AppView>
        <LoadingView refreshing={refreshing} onRefresh={onRefresh} />
      </AppView>
    );
  }

  const publicProfile = profilePublicDataFromUpload(data.profile);

  const onEdit = () => {
    openPath(AppPaths.editUserProfile({userID: id}));
  };

  const onViewInContext = () => {
    openPath(AppPaths.userProfile(id));
  };

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        overScroll={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <ModerationContentLayoutView
          header={publicProfile ? <UserProfileView user={publicProfile} setRefreshing={setRefreshing} /> : null}
          content={
            <ModerationContentSectionView testIDPrefix={'profileModerate'} onViewInContext={onViewInContext}>
              {publicProfile ? null : (
                <GroupContentRow>
                  <Text>Empty profile.</Text>
                </GroupContentRow>
              )}
            </ModerationContentSectionView>
          }
          actions={
            <ModerationContentVisibilitySectionView
              data={data}
              testIDPrefix={'profileModerate'}
              onEdit={publicProfile ? onEdit : undefined}>
              <ModeratorEditUsernameButtonView
                userID={id}
                username={publicProfile?.header.username}
                disabled={!publicProfile}
              />
            </ModerationContentVisibilitySectionView>
          }
          history={<ModerationContentHistorySectionView edits={data.edits} renderEdit={renderEdit} />}
          reports={<ModerationContentReportsSectionView reports={data.reports} />}
          author={<ModerationContentAuthorSectionView moderateUserID={id} />}
        />
      </ScrollingContentView>
      <ModeratorReportFAB
        reports={data.reports}
        testIDPrefix={'profileModerate'}
        onHandleAll={() => actions.handleAll(data.reports)}
        onCloseAll={() => actions.closeAll(data.reports)}
      />
    </AppView>
  );
};

export const ModerateProfileScreen = (props: Props) => {
  return (
    <ModeratorFeatureScreen>
      <ModerateProfileScreenInner {...props} />
    </ModeratorFeatureScreen>
  );
};
