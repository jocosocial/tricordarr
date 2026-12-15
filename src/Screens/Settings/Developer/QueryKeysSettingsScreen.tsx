import type {StackScreenProps} from '@react-navigation/stack';
import {type Query, useQueryClient} from '@tanstack/react-query';
import React, {useCallback, useEffect, useState} from 'react';
import {Divider} from 'react-native-paper';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {AppFlashList} from '#src/Components/Lists/AppFlashList';
import {QueryCacheListItem} from '#src/Components/Lists/Items/Settings/QueryCacheListItem';
import {AppView} from '#src/Components/Views/AppView';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {
  SettingsStackParamList,
  SettingsStackScreenComponents,
} from '#src/Navigation/Stacks/Settings/SettingsStackComponents';

export type Props = StackScreenProps<
  SettingsStackParamList,
  typeof SettingsStackScreenComponents.queryKeysSettingsScreen
>;

export const QueryKeysSettingsScreen = () => {
  const openPath = useOpenPath();
  const queryClient = useQueryClient();
  const [contents, setContents] = useState<Query[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(() => {
    setRefreshing(true);
    setContents(queryClient.getQueryCache().getAll());
    setRefreshing(false);
  }, [queryClient]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const renderItem = ({item}: {item: Query}) => {
    const onPress = () => openPath(AppPaths.queryDataSettings(item.queryHash));
    return <QueryCacheListItem query={item} onPress={onPress} />;
  };

  const itemSeparator = () => <Divider bold={true} />;

  return (
    <AppView>
      <AppFlashList
        renderItem={renderItem}
        data={contents}
        refreshControl={<AppRefreshControl onRefresh={refresh} refreshing={refreshing} />}
        renderItemSeparator={itemSeparator}
        enableScrollButton={false}
      />
    </AppView>
  );
};
