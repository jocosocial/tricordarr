import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect} from 'react';

import {ModeratorReportFAB} from '#src/Components/Buttons/FloatingActionButtons/ModeratorReportFAB';
import {useModerationHeaderButtons} from '#src/Components/Buttons/HeaderButtons/ModerationHeaderButtons';
import {FezCard} from '#src/Components/Cards/Schedule/FezCard';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {GroupContentRow} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ModerationContentAuthorSectionView} from '#src/Components/Views/Moderation/Content/ModerationContentAuthorSectionView';
import {ModerationContentLayoutView} from '#src/Components/Views/Moderation/Content/ModerationContentLayoutView';
import {ModerationContentParticipantsSectionView} from '#src/Components/Views/Moderation/Content/ModerationContentParticipantsSectionView';
import {ModerationContentReportsSectionView} from '#src/Components/Views/Moderation/Content/ModerationContentReportsSectionView';
import {ModerationContentSectionView} from '#src/Components/Views/Moderation/Content/ModerationContentSectionView';
import {ModerationContentVisibilitySectionView} from '#src/Components/Views/Moderation/Content/ModerationContentVisibilitySectionView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {ModerationDeletedWarningView} from '#src/Components/Views/Warnings/ModerationDeletedWarningView';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {FezType} from '#src/Enums/FezType';
import {AppIcons} from '#src/Enums/Icons';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useModerationContentActions} from '#src/Hooks/Moderation/useModerationContentActions';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {alertRemovePrivateEventMember} from '#src/Libraries/Alerts/ModerationAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {ShareContentType} from '#src/Libraries/Sharing';
import {
  type CommonStackComponents,
  type CommonStackParamList,
  useCommonStack,
} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {getPrivateEventModerationCacheKeys} from '#src/Queries/Moderation/ModerationCacheKeys';
import {usePrivateEventMemberRemoveMutation} from '#src/Queries/Moderation/ModerationMutations';
import {usePrivateEventModerationQuery} from '#src/Queries/Moderation/ModerationQueries';
import {ModeratorFeatureScreen} from '#src/Screens/Checkpoint/ModeratorFeatureScreen';
import type {FezData, UserHeader} from '#src/Structs/ControllerStructs';

type Props = NativeStackScreenProps<CommonStackParamList, typeof CommonStackComponents.moderatePrivateEventScreen>;

const ModeratePrivateEventScreenInner = ({route}: Props) => {
  const {id} = route.params;
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const {setSnackbarPayload} = useSnackbar();
  const {data, refetch, isLoading} = usePrivateEventModerationQuery(id);
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const actions = useModerationContentActions(getPrivateEventModerationCacheKeys(id));
  const removeMutation = usePrivateEventMemberRemoveMutation();
  const getNavButtons = useModerationHeaderButtons({
    contentType: ShareContentType.privateEvent,
    contentID: id,
    contentIcon: AppIcons.personalEvent,
    moderateType: ShareContentType.privateEventModerate,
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

  const event = data.personalEvent;

  /**
   * The moderation API returns a trimmed-down PersonalEventData rather than a full FezData,
   * so adapt it here to reuse FezCard for consistent content rendering across moderation screens.
   */
  const fez: FezData = {
    fezID: event.personalEventID,
    owner: event.owner,
    fezType: FezType.privateEvent,
    visibility: event.visibility,
    title: event.title,
    info: event.description ?? '',
    startTime: event.startTime,
    endTime: event.endTime,
    timeZone: event.timeZone,
    timeZoneID: event.timeZoneID,
    location: event.location,
    participantCount: event.participants.length,
    minParticipants: 0,
    maxParticipants: event.participants.length,
    cancelled: false,
    lastModificationTime: event.lastUpdateTime,
  };

  /**
   * Confirms and removes a participant from this private event.
   */
  const onRemove = (user: UserHeader) => {
    alertRemovePrivateEventMember(user.username, () => {
      removeMutation.mutate(
        {eventID: id, userID: user.userID, moderationKeys: actions.moderationKeys},
        {
          onSuccess: () => {
            setSnackbarPayload({message: `@${user.username} removed from this private event.`, messageType: 'info'});
          },
        },
      );
    });
  };

  /**
   * Opens the public private-event screen for this item.
   */
  const onViewInContext = () => {
    openPath(AppPaths.personalEvent(id));
  };

  return (
    <AppView>
      <ModerationDeletedWarningView contentLabel={'private event'} visible={data.isDeleted} />
      <ScrollingContentView
        isStack={true}
        overScroll={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <ModerationContentLayoutView
          content={
            <ModerationContentSectionView testIDPrefix={'privateEventModerate'} onViewInContext={onViewInContext}>
              <GroupContentRow>
                <FezCard fez={fez} showDay={true} disabled={true} showDescription={true} />
              </GroupContentRow>
            </ModerationContentSectionView>
          }
          actions={
            <ModerationContentVisibilitySectionView
              canChangeState={false}
              isDeleted={data.isDeleted}
              testIDPrefix={'privateEventModerate'}
            />
          }
          history={
            <ModerationContentParticipantsSectionView
              participants={event.participants}
              owner={event.owner}
              isDeleted={data.isDeleted}
              isRemoving={removeMutation.isPending}
              removingUserID={removeMutation.variables?.userID}
              onRemove={onRemove}
            />
          }
          reports={<ModerationContentReportsSectionView reports={data.reports} />}
          author={<ModerationContentAuthorSectionView moderateUserID={event.owner.userID} />}
        />
      </ScrollingContentView>
      <ModeratorReportFAB
        reports={data.reports}
        testIDPrefix={'personalEventModerate'}
        onHandleAll={() => actions.handleAll(data.reports)}
        onCloseAll={() => actions.closeAll(data.reports)}
      />
    </AppView>
  );
};

export const ModeratePrivateEventScreen = (props: Props) => {
  return (
    <ModeratorFeatureScreen>
      <ModeratePrivateEventScreenInner {...props} />
    </ModeratorFeatureScreen>
  );
};
