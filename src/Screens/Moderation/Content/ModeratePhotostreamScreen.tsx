import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect} from 'react';

import {ModeratorReportFAB} from '#src/Components/Buttons/FloatingActionButtons/ModeratorReportFAB';
import {useModerationHeaderButtons} from '#src/Components/Buttons/HeaderButtons/ModerationHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {PhotostreamListItem} from '#src/Components/Lists/Items/Photostream/PhotostreamListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ModerationContentAuthorSectionView} from '#src/Components/Views/Moderation/Content/ModerationContentAuthorSectionView';
import {ModerationContentLayoutView} from '#src/Components/Views/Moderation/Content/ModerationContentLayoutView';
import {ModerationContentReportsSectionView} from '#src/Components/Views/Moderation/Content/ModerationContentReportsSectionView';
import {ModerationContentVisibilitySectionView} from '#src/Components/Views/Moderation/Content/ModerationContentVisibilitySectionView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {ModerationDeletedWarningView} from '#src/Components/Views/Warnings/ModerationDeletedWarningView';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useModerationContentActions} from '#src/Hooks/Moderation/useModerationContentActions';
import {useOpenUserContent} from '#src/Hooks/User/useOpenUserContent';
import {alertDeleteModeratedContent} from '#src/Libraries/Alerts/ModerationAlerts';
import {ShareContentType} from '#src/Libraries/Sharing';
import {
  type CommonStackComponents,
  type CommonStackParamList,
  useCommonStack,
} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {getPhotostreamModerationCacheKeys} from '#src/Queries/Moderation/ModerationCacheKeys';
import {usePhotostreamModerationDeleteMutation} from '#src/Queries/Moderation/ModerationMutations';
import {usePhotostreamModerationQuery} from '#src/Queries/Moderation/ModerationQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {ModeratorFeatureScreen} from '#src/Screens/Checkpoint/ModeratorFeatureScreen';

type Props = NativeStackScreenProps<CommonStackParamList, typeof CommonStackComponents.moderatePhotostreamScreen>;

const ModeratePhotostreamScreenInner = ({route}: Props) => {
  const {id} = route.params;
  const navigation = useCommonStack();
  const openUserContent = useOpenUserContent();
  const {setSnackbarPayload} = useSnackbar();
  const {data, refetch, isLoading} = usePhotostreamModerationQuery(id);
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const actions = useModerationContentActions(getPhotostreamModerationCacheKeys(id));
  const deleteMutation = usePhotostreamModerationDeleteMutation();
  const getNavButtons = useModerationHeaderButtons({
    moderateType: ShareContentType.photostreamModerate,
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

  const onDelete = () => {
    alertDeleteModeratedContent('photostream photo', () => {
      deleteMutation.mutate(
        {photoID: id, postID: data.photo.postID, moderationKeys: actions.moderationKeys},
        {
          onSuccess: () => {
            setSnackbarPayload({message: 'Photo deleted.', messageType: 'info'});
          },
        },
      );
    });
  };

  return (
    <AppView>
      <ModerationDeletedWarningView contentLabel={'photostream photo'} visible={data.isDeleted} />
      <ScrollingContentView
        isStack={true}
        overScroll={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <ModerationContentLayoutView
          content={
            <RowGroup title={'Content'}>
              <PhotostreamListItem item={data.photo} hideMenuButton={true} />
            </RowGroup>
          }
          actions={
            <ModerationContentVisibilitySectionView
              canChangeState={false}
              isDeleted={data.isDeleted}
              testIDPrefix={'photostreamModerate'}
              onDelete={onDelete}
              isDeleting={deleteMutation.isPending}
            />
          }
          reports={<ModerationContentReportsSectionView reports={data.reports} />}
          author={
            <ModerationContentAuthorSectionView moderateUserID={data.photo.author.userID}>
              <NavigationListItem
                title={'All Photostream'}
                description={'View all photostream photos by this user.'}
                onPress={() => openUserContent('photostream', data.photo.author)}
              />
            </ModerationContentAuthorSectionView>
          }
        />
      </ScrollingContentView>
      <ModeratorReportFAB
        reports={data.reports}
        testIDPrefix={'photostreamModerate'}
        onHandleAll={() => actions.handleAll(data.reports)}
        onCloseAll={() => actions.closeAll(data.reports)}
      />
    </AppView>
  );
};

export const ModeratePhotostreamScreen = (props: Props) => {
  return (
    <ModeratorFeatureScreen>
      <DisabledFeatureScreen feature={SwiftarrFeature.photostream} onlyWhenOffForAll={true}>
        <ModeratePhotostreamScreenInner {...props} />
      </DisabledFeatureScreen>
    </ModeratorFeatureScreen>
  );
};
