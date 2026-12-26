import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {AdminDailyThemesFAB} from '#src/Components/Buttons/FloatingActionButtons/AdminDailyThemesFAB';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {DailyThemeCard} from '#src/Components/Cards/MainScreen/DailyThemeCard';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {DailyThemeCardList} from '#src/Components/Lists/DailyThemeCardList';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {AppIcons} from '#src/Enums/Icons';
import {useAdminAccess} from '#src/Hooks/Admin/useAdminAccess';
import {useAvailableWidth} from '#src/Hooks/Layout/useAvailableWidth';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getGridColumnCount} from '#src/Libraries/Layout/GridColumns';
import {CARD_GRID_MIN_ITEM_WIDTH} from '#src/Libraries/Layout/LayoutPresets';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useDailyThemeQuery} from '#src/Queries/Alert/DailyThemeQueries';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.dailyThemesScreen>;

export const DailyThemesScreen = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.dailyThemeHelp())} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  return (
    <PreRegistrationScreen>
      <DailyThemesScreenInner />
    </PreRegistrationScreen>
  );
};

/**
 * Every day's theme, as a column of cards on a phone and a grid of them on a tablet. A card pushes that day's theme as
 * a page of its own.
 */
const DailyThemesScreenInner = () => {
  const {data, refetch, isLoading, isRefetching} = useDailyThemeQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch, isRefreshing: isRefetching});
  const {cruiseDayIndex} = useCruise();
  const access = useAdminAccess();
  const {isCompact} = useFormFactor();
  const width = useAvailableWidth();
  // The grid takes the whole width beside the rail, so a drag anywhere scrolls it. A phone keeps one column.
  const columns = isCompact ? 1 : getGridColumnCount({width, minItemWidth: CARD_GRID_MIN_ITEM_WIDTH});

  if (isLoading) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView contentWidth={columns > 1 ? 'full' : 'reading'}>
      <ScrollingContentView
        isStack={true}
        // Leaves room under the last card for the FAB TwitarrTeam sees.
        overScroll={access.canManageThemes}
        // The band spans the content area, edge to rail; the cards stay in the column, or the grid.
        fullWidthHeader={<ListTitleView title={`Today is day #${cruiseDayIndex}`} />}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <DailyThemeCardList columns={columns}>
          {data?.map(dt => (
            <DailyThemeCard key={dt.cruiseDay} dailyTheme={dt} cardTitle={`Theme for day #${dt.cruiseDay}:`} />
          ))}
        </DailyThemeCardList>
      </ScrollingContentView>
      {access.canManageThemes && <AdminDailyThemesFAB />}
    </AppView>
  );
};
