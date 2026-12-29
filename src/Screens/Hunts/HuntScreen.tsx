import type {StackScreenProps} from '@react-navigation/stack';
import type {AxiosError} from 'axios';
import React, {useCallback, useEffect} from 'react';
import {Text} from 'react-native-paper';

import {HuntHeaderButtons} from '#src/Components/Buttons/HeaderButtons/HuntHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {HuntPuzzleListItem} from '#src/Components/Lists/Items/Hunts/HuntPuzzleListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {ContentText} from '#src/Components/Text/ContentText';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HuntLoadErrorView} from '#src/Components/Views/Hunts/HuntLoadErrorView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useCanManageHunts} from '#src/Hooks/Hunt/useCanManageHunts';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getEventTimeString} from '#src/Libraries/DateTime';
import {ShareContentType} from '#src/Libraries/Sharing';
import {useEmptyListPane} from '#src/Navigation/Split/Panes';
import {useIsShown} from '#src/Navigation/Split/useIsShown';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useHuntQuery} from '#src/Queries/Hunts/HuntQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {ErrorResponse} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.huntScreen>;

/** Floor so a device clock ahead of the server cannot pin this to a 2s poll. */
const MIN_UNLOCK_REFETCH_MS = 30_000;

/**
 * Hunt detail: markdown description, unlocked puzzles, and next unlock time. Users who can manage hunts can also edit it
 * here, including while pre-registration or a feature switch keeps players out.
 */
export const HuntScreen = (props: Props) => {
  const canManageHunts = useCanManageHunts();

  return (
    <PreRegistrationScreen helpPath={AppPaths.huntHelp()} allowed={canManageHunts}>
      <DisabledFeatureScreen
        feature={SwiftarrFeature.hunts}
        urlPath={`/hunt/${props.route.params.huntID}`}
        onlyWhenOffForAll={canManageHunts}>
        <HuntScreenInner {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

/**
 * Hunt detail body: description, unlocked puzzles, next unlock time. On a tablet it is a list pane in place of the hunts,
 * and a puzzle opens beside it.
 */
const HuntScreenInner = ({navigation, route}: Props) => {
  const openPath = useOpenPath();
  const canManageHunts = useCanManageHunts();
  // Shown, not focused: in the list pane the hunt is on screen while the puzzle beside it has the focus.
  const isShown = useIsShown();
  const {data, isLoading, error, refetch} = useHuntQuery({
    huntID: route.params.huntID,
    options: {
      // Schedule the next fetch so newly unlocked puzzles appear without pull-to-refresh.
      refetchInterval: query => {
        // Screens nobody can see should not keep hitting the API.
        if (!isShown) {
          return false;
        }
        const nextUnlockTime = query.state.data?.nextUnlockTime;
        // No pending unlock: either everything is out or nothing is scheduled.
        if (!nextUnlockTime) {
          return false;
        }
        const msUntilUnlock = new Date(nextUnlockTime).getTime() - Date.now();
        // Unlock is due (or our clock is ahead of the server). Poll at the floor until
        // the response includes the new puzzle; a shorter interval would tight-loop on skew.
        if (msUntilUnlock <= 0) {
          return MIN_UNLOCK_REFETCH_MS;
        }
        // Wait until the advertised unlock, but never faster than the floor — a device
        // a few seconds ahead would otherwise collapse this into a 2s poll.
        return Math.max(msUntilUnlock, MIN_UNLOCK_REFETCH_MS);
      },
    },
  });
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const {tzAtTime} = useTimeZone();
  const {appConfig} = useConfig();
  const {commonStyles} = useStyles();
  // A hunt with no puzzles unlocked yet has nothing to pick beside it.
  useEmptyListPane(!isLoading && !data?.puzzles.length);

  const getNavButtons = useCallback(
    () => (
      <HuntHeaderButtons
        onHelp={() => openPath(AppPaths.huntHelp())}
        onEdit={canManageHunts ? () => openPath(AppPaths.huntEdit(route.params.huntID)) : undefined}
        shareContentType={ShareContentType.hunt}
        shareContentID={route.params.huntID}
      />
    ),
    [canManageHunts, openPath, route.params.huntID],
  );

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  if (isLoading) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  if (!data) {
    return (
      <HuntLoadErrorView
        resource={'hunt'}
        status={(error as AxiosError<ErrorResponse>)?.response?.status}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      />
    );
  }

  const nextUnlockLabel = data.nextUnlockTime
    ? getEventTimeString(
        data.nextUnlockTime,
        tzAtTime(new Date(data.nextUnlockTime)),
        appConfig.schedule.timeZoneLabelMode,
      )
    : undefined;

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <ListTitleView title={data.title} />
        {!!data.description && (
          <PaddedContentView padTop={true}>
            <ContentText text={data.description} forceMarkdown={true} />
          </PaddedContentView>
        )}
        {data.puzzles.length > 0 && (
          <RowGroup>
            {data.puzzles.map(puzzle => (
              <HuntPuzzleListItem key={puzzle.puzzleID} puzzle={puzzle} />
            ))}
          </RowGroup>
        )}
        {!!nextUnlockLabel && (
          <PaddedContentView padTop={data.puzzles.length === 0}>
            <Text style={commonStyles.onBackground}>Next puzzle unlocks at {nextUnlockLabel}</Text>
          </PaddedContentView>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
