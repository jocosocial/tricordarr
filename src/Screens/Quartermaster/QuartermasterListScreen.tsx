import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useMemo} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {QuartermasterFAB} from '#src/Components/Buttons/FloatingActionButtons/QuartermasterFAB';
import {UserFilterHeaderButton} from '#src/Components/Buttons/HeaderButtons/UserFilterHeaderButton';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {QuartermasterListHeader} from '#src/Components/Lists/Headers/QuartermasterListHeader';
import {QuartermasterFlashList} from '#src/Components/Lists/Quartermaster/QuartermasterFlashList';
import {AppView} from '#src/Components/Views/AppView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useQuartermasterFilter} from '#src/Context/Contexts/QuartermasterFilterContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useScrollToTopSignal} from '#src/Hooks/List/useScrollToTopSignal';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getQuartermasterLinkParams} from '#src/Libraries/Quartermaster/QuartermasterLinks';
import {useEmptyListPane} from '#src/Navigation/Split/Panes';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useQuartermasterListQuery} from '#src/Queries/Quartermaster/QuartermasterQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

export type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.quartermasterListScreen>;

/**
 * Quartermastarr have/need board. Checkpoints wrap the inner screen in the standard order.
 */
export const QuartermasterListScreen = (props: Props) => {
  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpPath={AppPaths.quartermasterHelp()}>
        <DisabledFeatureScreen feature={SwiftarrFeature.quartermaster} urlPath={'/quartermaster'}>
          <QuartermasterListScreenInner {...props} />
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </LoggedInScreen>
  );
};

/**
 * The Quartermastarr item list, with the Have/Need buttons and search bar as its header. Category, Mine, and the
 * submitted search live in `QuartermasterFilterContext`. On a tablet with room for two panes it is the list pane, and an
 * item opens beside it.
 */
const QuartermasterListScreenInner = ({navigation, route}: Props) => {
  const openPath = useOpenPath();
  const {hasVerified} = usePrivilege();
  const {
    quartermasterCategory,
    setQuartermasterCategory,
    quartermasterMine,
    setQuartermasterMine,
    quartermasterSearch,
  } = useQuartermasterFilter();
  const {category: routeCategory, mine: routeMine} = route.params ?? {};
  const scrollToTopIntent = useScrollToTopSignal();

  const {data, refetch, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage} = useQuartermasterListQuery({
    category: quartermasterCategory,
    mine: quartermasterMine,
    search: quartermasterSearch,
  });
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const {handleLoadNext} = usePagination({fetchNextPage, hasNextPage, isFetchingNextPage});

  const items = useMemo(() => data?.pages.flatMap(p => p.items) ?? [], [data]);
  useEmptyListPane(!isLoading && items.length === 0);

  const getNavButtons = useCallback(
    () => (
      <View>
        <MaterialHeaderButtons>
          <UserFilterHeaderButton
            title={'My Items'}
            active={quartermasterMine}
            onPress={() => setQuartermasterMine(!quartermasterMine)}
          />
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.quartermasterHelp())} />
        </MaterialHeaderButtons>
      </View>
    ),
    [openPath, quartermasterMine, setQuartermasterMine],
  );

  useEffect(() => {
    navigation.setOptions({headerRight: getNavButtons});
  }, [navigation, getNavButtons]);

  // Links can ask for a category or "mine" view: by path (the website's /need and /owned pages,
  // which aliases can't give params) or by query param. Explicit params win over the path.
  const linkedPath = route.path;
  useEffect(() => {
    const linked = {...getQuartermasterLinkParams(linkedPath)};
    const category = routeCategory ?? linked.category;
    const mine = routeMine ?? linked.mine;
    if (category) {
      setQuartermasterCategory(category);
    }
    if (mine !== undefined) {
      setQuartermasterMine(mine);
    }
  }, [linkedPath, routeCategory, routeMine, setQuartermasterCategory, setQuartermasterMine]);

  // Switching category, Mine or the search swaps the whole result set, so the list starts again from its top.
  const orderKey = JSON.stringify([quartermasterCategory, quartermasterMine, quartermasterSearch]);

  // The Have/Need buttons and search bar are the list's header. They stay mounted while a new category or search
  // loads, because the list stays mounted and shows its own loading footer instead of swapping to a spinner view.
  return (
    <AppView>
      <QuartermasterFlashList
        items={items}
        orderKey={orderKey}
        scrollToTopIntent={scrollToTopIntent}
        isLoading={isLoading}
        handleLoadNext={handleLoadNext}
        hasNextPage={hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderListHeader={QuartermasterListHeader}
        scrollButtonRaised={hasVerified}
      />
      {hasVerified && <QuartermasterFAB category={quartermasterCategory} />}
    </AppView>
  );
};
