import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useCallback, useEffect} from 'react';

import {ModeratorReportFAB} from '#src/Components/Buttons/FloatingActionButtons/ModeratorReportFAB';
import {useModerationHeaderButtons} from '#src/Components/Buttons/HeaderButtons/ModerationHeaderButtons';
import {FezCard} from '#src/Components/Cards/Schedule/FezCard';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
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
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {ModerationDeletedWarningView} from '#src/Components/Views/Warnings/ModerationDeletedWarningView';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useModerationContentActions} from '#src/Hooks/Moderation/useModerationContentActions';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {alertDeleteModeratedContent, alertViewPrivateSeamail} from '#src/Libraries/Alerts/ModerationAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getFezPublicShare} from '#src/Libraries/Moderation/Share';
import {ShareContentType} from '#src/Libraries/Sharing';
import {
  type CommonStackComponents,
  type CommonStackParamList,
  useCommonStack,
} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useFezDeleteMutation} from '#src/Queries/Fez/FezMutations';
import {getFezModerationCacheKeys} from '#src/Queries/Moderation/ModerationCacheKeys';
import {useFezModerationQuery} from '#src/Queries/Moderation/ModerationQueries';
import {ModeratorFeatureScreen} from '#src/Screens/Checkpoint/ModeratorFeatureScreen';
import type {FezEditLogData} from '#src/Structs/ControllerStructs';

type Props = NativeStackScreenProps<CommonStackParamList, typeof CommonStackComponents.moderateLfgScreen>;

/**
 * A single LFG for moderators.
 */
const ModerateLfgScreenInner = ({route}: Props) => {
  const openPath = useOpenPath();
  const {id} = route.params;
  const navigation = useCommonStack();
  const {setSnackbarPayload} = useSnackbar();
  const {data, refetch, isLoading} = useFezModerationQuery(id);
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const actions = useModerationContentActions(getFezModerationCacheKeys(id));
  const deleteMutation = useFezDeleteMutation();
  const fezShare = data ? getFezPublicShare(data.fez.fezType, data.fez.fezID) : undefined;
  const getNavButtons = useModerationHeaderButtons({
    moderateType: ShareContentType.fezModerate,
    moderateID: id,
    ...fezShare,
  });

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
      ...(data && {title: `Moderate ${FezTypeHelpers.getChatTypeString(data.fez.fezType)}`}),
    });
  }, [data, getNavButtons, navigation]);

  /**
   * Renders one previous fez title/info/location edit as a compact content row.
   */
  const renderEdit = useCallback((edit: FezEditLogData) => {
    return (
      <ModerationEditListItem
        author={edit.author}
        timestamp={edit.createdAt}
        text={[edit.title, edit.info, edit.location].filter(Boolean).join('\n')}
      />
    );
  }, []);

  if (isLoading || !data) {
    return (
      <AppView>
        <LoadingView refreshing={refreshing} onRefresh={onRefresh} />
      </AppView>
    );
  }

  const fez = data.fez;
  const isLfg = FezTypeHelpers.isLFGType(fez.fezType);
  const isPrivateEvent = FezTypeHelpers.isPrivateEventType(fez.fezType);
  const isSeamail = FezTypeHelpers.isSeamailType(fez.fezType);
  const contentLabel = FezTypeHelpers.getChatTypeString(fez.fezType);

  const onDelete = () => {
    alertDeleteModeratedContent(contentLabel, () => {
      deleteMutation.mutate(
        {fezID: fez.fezID, moderationKeys: actions.moderationKeys},
        {
          onSuccess: () => {
            setSnackbarPayload({message: `${contentLabel} deleted.`, messageType: 'info'});
          },
        },
      );
    });
  };

  const onEdit = () => {
    if (isLfg) {
      openPath(AppPaths.lfgEdit(fez.fezID, {intent: 'moderate'}));
      return;
    }
    if (isPrivateEvent) {
      openPath(AppPaths.personalEventEdit(fez.fezID, {intent: 'moderate'}));
      return;
    }
    openPath(AppPaths.seamailEdit(fez.fezID, {intent: 'moderate'}));
  };

  const onViewInContext = () => {
    if (isLfg) {
      openPath(AppPaths.lfg(fez.fezID));
      return;
    }
    if (isPrivateEvent) {
      openPath(AppPaths.personalEvent(fez.fezID));
      return;
    }
    alertViewPrivateSeamail(() => {
      openPath(AppPaths.seamailChat(fez.fezID));
    });
  };

  return (
    <AppView>
      <ModerationDeletedWarningView contentLabel={contentLabel} visible={data.isDeleted} />
      <ScrollingContentView
        isStack={true}
        overScroll={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <ModerationContentLayoutView
          content={
            <ModerationContentSectionView testIDPrefix={'fezModerate'} onViewInContext={onViewInContext}>
              <GroupContentRow>
                <FezCard fez={fez} showDay={true} disabled={true} showDescription={true} />
              </GroupContentRow>
            </ModerationContentSectionView>
          }
          actions={
            <ModerationContentVisibilitySectionView
              data={data}
              testIDPrefix={'fezModerate'}
              onEdit={onEdit}
              onDelete={onDelete}
              isDeleting={deleteMutation.isPending}
            />
          }
          history={<ModerationContentHistorySectionView edits={data.edits} renderEdit={renderEdit} />}
          reports={
            <ModerationContentReportsSectionView
              reports={data.reports}
              emptyMessage={isSeamail ? 'Seamails cannot be reported.' : undefined}
            />
          }
          author={<ModerationContentAuthorSectionView moderateUserID={fez.owner.userID} />}
        />
      </ScrollingContentView>
      <ModeratorReportFAB
        reports={data.reports}
        testIDPrefix={'fezModerate'}
        onHandleAll={() => actions.handleAll(data.reports)}
        onCloseAll={() => actions.closeAll(data.reports)}
      />
    </AppView>
  );
};

export const ModerateLfgScreen = (props: Props) => {
  return (
    <ModeratorFeatureScreen>
      <ModerateLfgScreenInner {...props} />
    </ModeratorFeatureScreen>
  );
};
