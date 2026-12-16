import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {FlashListRef} from '@shopify/flash-list';
import React, {useCallback, useEffect, useMemo, useRef} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {CommunitySupportFAB} from '#src/Components/Buttons/FloatingActionButtons/CommunitySupportFAB';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {CommunitySupportReportFlashList} from '#src/Components/Lists/CommunitySupport/CommunitySupportReportFlashList';
import {CommunitySupportReportsFilterMenu} from '#src/Components/Menus/CommunitySupport/CommunitySupportReportsFilterMenu';
import {AppView} from '#src/Components/Views/AppView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useCommunitySupportFilter} from '#src/Context/Contexts/CommunitySupportFilterContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useCommunitySupportReportsQuery} from '#src/Queries/CommunitySupport/CommunitySupportQueries';
import {CommunitySupportFeatureScreen} from '#src/Screens/Checkpoint/CommunitySupportFeatureScreen';
import type {CommunitySupportReportListData} from '#src/Structs/ControllerStructs';

type Props = NativeStackScreenProps<CommonStackParamList, typeof CommonStackComponents.communitySupportReportsScreen>;

/**
 * The Community Support report queue, newest first, narrowed by the status filter in
 * `CommunitySupportFilterContext`.
 */
const CommunitySupportReportsScreenInner = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const {communitySupportStatuses} = useCommunitySupportFilter();
  const listRef = useRef<FlashListRef<CommunitySupportReportListData>>(null);

  const {data, refetch, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage} = useCommunitySupportReportsQuery({
    statuses: communitySupportStatuses,
  });
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const {handleLoadNext} = usePagination({fetchNextPage, hasNextPage, isFetchingNextPage});

  const reports = useMemo(() => data?.pages.flatMap(page => page.items) ?? [], [data]);

  const getNavButtons = useCallback(
    () => (
      <View>
        <MaterialHeaderButtons>
          <CommunitySupportReportsFilterMenu />
          <Item
            title={'Help'}
            iconName={AppIcons.help}
            onPress={() => openPath(AppPaths.communitySupportHelp())}
            testID={'headerHelp-headerButton'}
          />
        </MaterialHeaderButtons>
      </View>
    ),
    [openPath],
  );

  useEffect(() => {
    navigation.setOptions({headerRight: getNavButtons});
  }, [navigation, getNavButtons]);

  // A different filter swaps the whole result set, so start from the top.
  useEffect(() => {
    listRef.current?.scrollToOffset({offset: 0, animated: false});
  }, [communitySupportStatuses]);

  return (
    <AppView>
      <View style={commonStyles.flex}>
        {isLoading ? (
          <LoadingView />
        ) : (
          <CommunitySupportReportFlashList
            ref={listRef}
            reports={reports}
            handleLoadNext={handleLoadNext}
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            scrollButtonRaised={true}
          />
        )}
      </View>
      <CommunitySupportFAB />
    </AppView>
  );
};

export const CommunitySupportReportsScreen = (props: Props) => {
  return (
    <CommunitySupportFeatureScreen>
      <CommunitySupportReportsScreenInner {...props} />
    </CommunitySupportFeatureScreen>
  );
};
