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
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {AppIcons} from '#src/Enums/Icons';
import {useAdminAccess} from '#src/Hooks/Admin/useAdminAccess';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useDailyThemeQuery} from '#src/Queries/Alert/DailyThemeQueries';
import {MaintenanceModeScreen} from '#src/Screens/Checkpoint/MaintenanceModeScreen';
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
    <MaintenanceModeScreen>
      <PreRegistrationScreen>
        <DailyThemesScreenInner />
      </PreRegistrationScreen>
    </MaintenanceModeScreen>
  );
};

const DailyThemesScreenInner = () => {
  const {data, refetch, isLoading, isRefetching} = useDailyThemeQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch, isRefreshing: isRefetching});
  const {cruiseDayIndex} = useCruise();
  const access = useAdminAccess();

  if (isLoading) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        // Leaves room under the last card for the FAB TwitarrTeam sees.
        overScroll={access.canManageThemes}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <PaddedContentView padSides={false} padBottom={false}>
          <ListTitleView title={`Today is day #${cruiseDayIndex}`} />
        </PaddedContentView>
        <DailyThemeCardList>
          {data?.map(dt => (
            <DailyThemeCard key={dt.cruiseDay} dailyTheme={dt} cardTitle={`Theme for day #${dt.cruiseDay}:`} />
          ))}
        </DailyThemeCardList>
      </ScrollingContentView>
      {access.canManageThemes && <AdminDailyThemesFAB />}
    </AppView>
  );
};
