import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {APIImage} from '#src/Components/Images/APIImage';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {ColumnsView} from '#src/Components/Views/Content/ColumnsView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useAdminAccess} from '#src/Hooks/Admin/useAdminAccess';
import {usePageSpace} from '#src/Hooks/Layout/usePageSpace';
import {useDailyThemeData} from '#src/Hooks/UI/useDailyTheme';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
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

/**
 * One theme's title and info, with its picture below them on a phone, or beside them where the page has room.
 */
const DailyThemeScreenInner = ({
  navigation,
  dailyTheme,
  refetch,
}: Props & {dailyTheme: DailyThemeData; refetch: () => Promise<unknown>}) => {
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const access = useAdminAccess();
  const [refreshing, setRefreshing] = useState(false);
  const {pageSpace, onLayout} = usePageSpace();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        imageView: {
          ...commonStyles.marginHorizontal,
          ...commonStyles.marginVerticalSmall,
        },
      }),
    [commonStyles],
  );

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
              onPress={() => openPath(AppPaths.adminDailyThemeEdit(dailyTheme.themeID))}
            />
          )}
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.dailyThemeHelp())} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [canEdit, dailyTheme.themeID, openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const onRefresh = () => {
    setRefreshing(true);
    void refetch().then(() => setRefreshing(false));
  };

  const rows = (
    <RowGroup>
      <DataFieldListItem description={dailyTheme.title} title={'Title'} />
      <DataFieldListItem description={dailyTheme.info} title={'Info'} />
    </RowGroup>
  );

  const picture = dailyTheme.image ? (
    <View style={styles.imageView}>
      <APIImage path={dailyTheme.image} />
    </View>
  ) : undefined;

  // The page is measured outside the scroll view, whose content column is capped, so the width that decides columns
  // doesn't depend on the cap it then chooses. The picture takes the wider column beside the text. Without a picture
  // there is nothing to put beside the text, so it stays one readable column, as it does on a phone.
  const inColumns = !!picture && pageSpace === 'columns';

  return (
    <AppView contentWidth={inColumns ? 'full' : 'reading'}>
      <View style={commonStyles.flex} onLayout={onLayout}>
        <ScrollingContentView
          isStack={true}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
          {inColumns ? (
            <ColumnsView preset={'sidebar'} columns={[rows, picture]} />
          ) : (
            <>
              {rows}
              {picture}
            </>
          )}
        </ScrollingContentView>
      </View>
    </AppView>
  );
};
