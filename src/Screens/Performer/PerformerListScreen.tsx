import type {StackScreenProps} from '@react-navigation/stack';
import type {FlashListRef} from '@shopify/flash-list';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {PerformerTypeButtons} from '#src/Components/Buttons/SegmentedButtons/PerformerTypeButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {PerformerFlashList} from '#src/Components/Lists/Performer/PerformerFlashList';
import {PerformerListActionsMenu} from '#src/Components/Menus/Performer/PerformerListActionsMenu';
import {AppView} from '#src/Components/Views/AppView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {type PerformerType, usePerformersQuery} from '#src/Queries/Performer/PerformerQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {MaintenanceModeScreen} from '#src/Screens/Checkpoint/MaintenanceModeScreen';
import type {PerformerHeaderData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.performerListScreen>;

export const PerformerListScreen = (props: Props) => {
  return (
    <MaintenanceModeScreen>
      <DisabledFeatureScreen feature={SwiftarrFeature.performers} urlPath={'/performers'}>
        <PerformerListScreenInner {...props} />
      </DisabledFeatureScreen>
    </MaintenanceModeScreen>
  );
};

/** Widest the Official and Shadow buttons grow on a wide grid. */
const TYPE_BUTTONS_MAX_WIDTH = 480;

const PerformerListScreenInner = ({navigation, route}: Props) => {
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        // Centered and capped so the buttons do not stretch across a five column grid.
        typeButtons: {
          ...commonStyles.paddingTopSmall,
          ...commonStyles.paddingBottomSmall,
          ...commonStyles.paddingHorizontalSmall,
          width: '100%',
          maxWidth: TYPE_BUTTONS_MAX_WIDTH,
          alignSelf: 'center',
        },
      }),
    [commonStyles],
  );
  const [performerType, setPerformerType] = useState<PerformerType>(route.params?.performerType || 'official');
  const {data, refetch, isFetching, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading} = usePerformersQuery({
    performerType: performerType,
  });
  const {refreshing, onRefresh} = useRefresh({refresh: refetch, isRefreshing: isFetching});
  const {handleLoadNext} = usePagination({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  });
  const flashListRef = useRef<FlashListRef<PerformerHeaderData>>(null);
  const [performers, setPerformers] = useState<PerformerHeaderData[]>([]);

  /**
   * Open the tapped performer's page.
   */
  const onPressPerformer = useCallback(
    (header: PerformerHeaderData) => {
      if (header.id) {
        openPath(AppPaths.performer(header.id));
      }
    },
    [openPath],
  );

  const renderListHeader = useCallback(() => {
    return (
      <View style={styles.typeButtons}>
        <PerformerTypeButtons performerType={performerType} setPerformerType={setPerformerType} />
      </View>
    );
  }, [performerType, styles.typeButtons]);

  const getHeaderButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item
            title={'Search'}
            iconName={AppIcons.search}
            onPress={() => openPath(AppPaths.performerSearch({performerType}))}
          />
          <PerformerListActionsMenu />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath, performerType]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getHeaderButtons,
    });
  }, [navigation, getHeaderButtons]);

  /**
   * Effect to set the performers list when the data loads.
   */
  useEffect(() => {
    if (data) {
      setPerformers(data.pages.flatMap(p => p.performers));
    }
  }, [data]);

  if (isLoading) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  // The grid fills the window beside the rail; the list scrolls from edge to edge, so a drag anywhere scrolls it.
  return (
    <AppView contentWidth={'full'}>
      <PerformerFlashList
        ref={flashListRef}
        width={'full'}
        items={performers}
        handleLoadNext={handleLoadNext}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderListHeader={renderListHeader}
        onPress={onPressPerformer}
      />
    </AppView>
  );
};
