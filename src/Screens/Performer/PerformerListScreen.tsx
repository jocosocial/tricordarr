import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {PerformerSelfFAB} from '#src/Components/Buttons/FloatingActionButtons/PerformerSelfFAB';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {PerformerTypeButtons} from '#src/Components/Buttons/SegmentedButtons/PerformerTypeButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {PerformerGridList} from '#src/Components/Lists/Performer/PerformerGridList';
import {PerformerListActionsMenu} from '#src/Components/Menus/Performer/PerformerListActionsMenu';
import {AppView} from '#src/Components/Views/AppView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useCanManageOwnPerformer} from '#src/Hooks/Performer/useCanManageOwnPerformer';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {type PerformerType, usePerformerSelfQuery, usePerformersQuery} from '#src/Queries/Performer/PerformerQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import type {PerformerHeaderData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.performerListScreen>;

export const PerformerListScreen = (props: Props) => {
  return (
    <DisabledFeatureScreen feature={SwiftarrFeature.performers} urlPath={'/performers'}>
      <PerformerListScreenInner {...props} />
    </DisabledFeatureScreen>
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
  // Kept in the route, so the choice survives the screen being mounted again when a tablet is turned.
  const performerType: PerformerType = route.params?.performerType ?? 'official';
  const setPerformerType = useCallback(
    (type: PerformerType) => navigation.setParams({performerType: type}),
    [navigation],
  );
  const canManageOwnPerformer = useCanManageOwnPerformer();
  const isShadow = performerType === 'shadow';
  // A host who made their profile through an event can't make one here, but gets the button to reach the one they have.
  const {data: ownPerformer} = usePerformerSelfQuery({enabled: isShadow && !canManageOwnPerformer});
  const showFab = isShadow && (canManageOwnPerformer || !!ownPerformer?.header.id);
  const {data, refetch, isFetching, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading} = usePerformersQuery({
    performerType: performerType,
  });
  const {refreshing, onRefresh} = useRefresh({refresh: refetch, isRefreshing: isFetching});
  const {handleLoadNext} = usePagination({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  });
  // There from the first render when cached, which the list needs to come back to its place.
  const performers = useMemo<PerformerHeaderData[]>(() => data?.pages.flatMap(p => p.performers) ?? [], [data]);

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
  }, [performerType, setPerformerType, styles.typeButtons]);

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
      <PerformerGridList
        restoreKey={`${route.key}-${performerType}`}
        items={performers}
        handleLoadNext={handleLoadNext}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderListHeader={renderListHeader}
        onPress={onPressPerformer}
        scrollButtonRaised={showFab}
      />
      {showFab && <PerformerSelfFAB />}
    </AppView>
  );
};
