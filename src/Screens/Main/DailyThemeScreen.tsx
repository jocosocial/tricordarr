import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {APIImage} from '#src/Components/Images/APIImage';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useAdminAccess} from '#src/Hooks/Admin/useAdminAccess';
import {useDailyThemeData} from '#src/Hooks/UI/useDailyTheme';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {DailyThemeData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.dailyThemeScreen>;

/**
 * The details of the theme for one cruise day. Resolves the theme from the daily theme list cache by day.
 */
export const DailyThemeScreen = (props: Props) => {
  const {data, error, refetch} = useDailyThemeData(props.route.params.cruiseDay);
  return (
    <LoadGateView data={data} error={error} refetch={refetch} errorMessage={'Unable to load this theme.'}>
      {dailyTheme => <DailyThemeScreenInner {...props} dailyTheme={dailyTheme} refetch={refetch} />}
    </LoadGateView>
  );
};

const DailyThemeScreenInner = ({
  navigation,
  dailyTheme,
  refetch,
}: Props & {dailyTheme: DailyThemeData; refetch: () => Promise<unknown>}) => {
  const {commonStyles} = useStyles();
  const access = useAdminAccess();
  const [refreshing, setRefreshing] = useState(false);
  const styles = StyleSheet.create({
    imageView: {
      ...commonStyles.marginHorizontal,
      ...commonStyles.marginVerticalSmall,
    },
  });

  // The default themes shown for days without one are not saved, so there is nothing to edit.
  const canEdit = access.canManageThemes && !dailyTheme.themeID.startsWith('default_theme');

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          {canEdit && (
            <Item
              title={'Edit'}
              iconName={AppIcons.edit}
              onPress={() =>
                navigation.push(CommonStackComponents.adminDailyThemeEditScreen, {themeID: dailyTheme.themeID})
              }
            />
          )}
          <Item
            title={'Help'}
            iconName={AppIcons.help}
            onPress={() => navigation.push(CommonStackComponents.dailyThemeHelpScreen)}
          />
        </MaterialHeaderButtons>
      </View>
    );
  }, [canEdit, dailyTheme.themeID, navigation]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const onRefresh = () => {
    setRefreshing(true);
    void refetch().then(() => setRefreshing(false));
  };

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <ListSection>
          <DataFieldListItem description={dailyTheme.title} title={'Title'} />
          <DataFieldListItem description={dailyTheme.info} title={'Info'} />
          {dailyTheme.image && (
            <View style={styles.imageView}>
              <APIImage path={dailyTheme.image} />
            </View>
          )}
        </ListSection>
      </ScrollingContentView>
    </AppView>
  );
};
