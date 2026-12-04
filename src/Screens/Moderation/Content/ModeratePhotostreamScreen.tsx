import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect} from 'react';

import {ModeratorReportFAB} from '#src/Components/Buttons/FloatingActionButtons/ModeratorReportFAB';
import {useModerationHeaderButtons} from '#src/Components/Buttons/HeaderButtons/ModerationHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {PhotostreamListItem} from '#src/Components/Lists/Items/Photostream/PhotostreamListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ModerationContentAuthorSectionView} from '#src/Components/Views/Moderation/Content/ModerationContentAuthorSectionView';
import {ModerationContentReportsSectionView} from '#src/Components/Views/Moderation/Content/ModerationContentReportsSectionView';
import {ModerationContentVisibilitySectionView} from '#src/Components/Views/Moderation/Content/ModerationContentVisibilitySectionView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {ModerationDeletedWarningView} from '#src/Components/Views/Warnings/ModerationDeletedWarningView';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {PhotostreamModerationDataHelpers} from '#src/Helpers/Structs/ControllerStructsHelpers';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useModerationContentActions} from '#src/Hooks/Moderation/useModerationContentActions';
import {usePhotostreamCacheReducer} from '#src/Hooks/Photostream/usePhotostreamCacheReducer';
import {alertDeleteModeratedContent} from '#src/Libraries/Alerts/ModerationAlerts';
import {ShareContentType} from '#src/Libraries/Sharing';
import {
  CommonStackComponents,
  type CommonStackParamList,
  useCommonStack,
} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {usePhotostreamModerationDeleteMutation} from '#src/Queries/Moderation/ModerationMutations';
import {usePhotostreamModerationQuery} from '#src/Queries/Moderation/ModerationQueries';
import {ModeratorFeatureScreen} from '#src/Screens/Checkpoint/ModeratorFeatureScreen';

type Props = NativeStackScreenProps<CommonStackParamList, CommonStackComponents.moderatePhotostreamScreen>;

const ModeratePhotostreamScreenInner = ({route}: Props) => {
  const {id} = route.params;
  const navigation = useCommonStack();
  const {setSnackbarPayload} = useSnackbar();
  const {data, refetch, isLoading} = usePhotostreamModerationQuery(id);
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const actions = useModerationContentActions(PhotostreamModerationDataHelpers.getCacheKeys(id));
  const deleteMutation = usePhotostreamModerationDeleteMutation();
  const {removeImage} = usePhotostreamCacheReducer();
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
        {photoID: id},
        {
          onSuccess: async () => {
            // The stream lists are patched locally rather than invalidated (#622); the
            // invalidate below still covers the reports, action log and this screen's own
            // /mod/photostream query, which has to refetch for isDeleted to flip.
            removeImage(data.photo.postID);
            await actions.invalidate();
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
        <ListSection>
          <ListSubheader>Content</ListSubheader>
        </ListSection>
        <PhotostreamListItem item={data.photo} hideMenuButton={true} />
        <ModerationContentVisibilitySectionView
          canChangeState={false}
          isDeleted={data.isDeleted}
          testIDPrefix={'photostreamModerate'}
          onDelete={onDelete}
          isDeleting={deleteMutation.isPending}
        />
        <ModerationContentReportsSectionView reports={data.reports} />
        <ModerationContentAuthorSectionView moderateUserID={data.photo.author.userID}>
          <NavigationListItem
            title={'All Photostream'}
            description={'View all photostream photos by this user.'}
            onPress={() => navigation.push(CommonStackComponents.photostreamUserScreen, {user: data.photo.author})}
          />
        </ModerationContentAuthorSectionView>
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
      <ModeratePhotostreamScreenInner {...props} />
    </ModeratorFeatureScreen>
  );
};
