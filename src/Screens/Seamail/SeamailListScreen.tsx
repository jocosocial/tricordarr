import {useIsFocused} from '@react-navigation/native';
import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {SeamailFAB} from '#src/Components/Buttons/FloatingActionButtons/SeamailFAB';
import {SeamailSelectionHeaderButtons} from '#src/Components/Buttons/HeaderButtons/SeamailSelectionHeaderButtons';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {SeamailAccountButtons} from '#src/Components/Buttons/SegmentedButtons/SeamailAccountButtons';
import {SelectionButtons} from '#src/Components/Buttons/SegmentedButtons/SelectionButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {SeamailFlatList} from '#src/Components/Lists/Fez/SeamailFlatList';
import {SeamailFilterMenu} from '#src/Components/Menus/Seamail/SeamailFilterMenu';
import {SeamailListScreenActionsMenu} from '#src/Components/Menus/Seamail/SeamailListScreenActionsMenu';
import {AppView} from '#src/Components/Views/AppView';
import {ErrorView} from '#src/Components/Views/Static/ErrorView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useElevation} from '#src/Context/Contexts/ElevationContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSeamailFilter} from '#src/Context/Contexts/SeamailFilterContext';
import {useSelectable} from '#src/Context/Contexts/SelectableContext';
import {useSelection} from '#src/Context/Contexts/SelectionContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSocket} from '#src/Context/Contexts/SocketContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {ElevationProvider} from '#src/Context/Providers/ElevationProvider';
import {SelectionProvider} from '#src/Context/Providers/SelectionProvider';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useCommunitySupportAccess} from '#src/Hooks/CommunitySupport/useCommunitySupportAccess';
import {useDeselectOnAction} from '#src/Hooks/List/useDeselectOnAction';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useScrollToTopSignal} from '#src/Hooks/List/useScrollToTopSignal';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {flattenPagesUnique} from '#src/Libraries/CacheReduction';
import type {ChatStackParamList} from '#src/Navigation/Stacks/Chat/ChatStackComponents';
import type {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';
import {useFezListQuery} from '#src/Queries/Fez/FezQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {FezData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<ChatStackParamList, typeof CommonStackComponents.seamailListScreen>;

export const SeamailListScreen = (props: Props) => {
  const {getLeftMainHeaderButtons, getLeftBackHeaderButtons} = useDrawer();

  // This has to live here rather than in SeamailListScreenInner: LoggedInScreen renders
  // NotLoggedInView instead of the inner component while logged out, which would otherwise leave
  // the header without a drawer/back button and strand the user. See LfgListScreen for the same
  // pattern.
  useEffect(() => {
    props.navigation.setOptions({
      headerLeft: props.route.params?.noDrawer ? getLeftBackHeaderButtons : getLeftMainHeaderButtons,
    });
  }, [getLeftMainHeaderButtons, getLeftBackHeaderButtons, props.navigation, props.route.params?.noDrawer]);

  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpPath={AppPaths.seamailHelp()}>
        <DisabledFeatureScreen feature={SwiftarrFeature.seamail} urlPath={'/seamail'}>
          <ElevationProvider
            key={props.route.params?.asPrivilegedUser ?? 'self'}
            initialElevation={props.route.params?.asPrivilegedUser}>
            <SelectionProvider>
              <SeamailListScreenInner {...props} />
            </SelectionProvider>
          </ElevationProvider>
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </LoggedInScreen>
  );
};

const SeamailListScreenInner = ({navigation, route}: Props) => {
  const openPath = useOpenPath();
  const {hasTwitarrTeam, hasModerator} = usePrivilege();
  const canAccessCommunitySupport = useCommunitySupportAccess();
  const {asPrivilegedUser} = useElevation();
  const {seamailOnlyNew, setSeamailOnlyNew, seamailFavorite, setSeamailFavorite, setSeamailChatCategories, fezType} =
    useSeamailFilter();
  const {data, error, refetch, isFetchingNextPage, hasNextPage, fetchNextPage, isLoading, isFetching} = useFezListQuery(
    {
      endpoint: 'joined',
      fezType,
      forUser: asPrivilegedUser,
      onlyNew: seamailOnlyNew,
      favorite: seamailFavorite,
      // The refetch options here mimick what happens with UserNotificationData in
      // NotificationDataPoller. The NotificationDataListener will handle updating based
      // on socket events, but privileged user seamail actions do not get socket events.
      options: {
        refetchOnWindowFocus: asPrivilegedUser ? 'always' : false,
        refetchOnMount: !!asPrivilegedUser,
      },
    },
  );
  const {closeFezSocket} = useSocket();
  const isFocused = useIsFocused();
  const {refetch: refetchUserNotificationData} = useUserNotificationDataQuery();
  const {commonStyles} = useStyles();
  const {currentUserID} = useSession();
  const [showFabLabel, setShowFabLabel] = useState(true);
  // Derived while rendering, so the list never has a new sort, filter or refresh state with the rows of the last one.
  const fezList = useMemo<FezData[]>(
    () =>
      data
        ? flattenPagesUnique(
            data,
            p => p.fezzes,
            fez => fez.fezID,
          )
        : [],
    [data],
  );
  const orderKey = JSON.stringify([fezType, asPrivilegedUser, seamailOnlyNew, seamailFavorite]);
  const scrollToTopSignal = useScrollToTopSignal();
  const [userSwitchScrollToTopIntent, setUserSwitchScrollToTopIntent] = useState<number | undefined>(undefined);
  const prevAsPrivilegedUserRef = useRef(asPrivilegedUser);
  const onScrollThreshold = (hasScrolled: boolean) => setShowFabLabel(!hasScrolled);
  const {selectedItems, enableSelection} = useSelection();
  const {fromFezData} = useSelectable();
  const deselectOnAction = useDeselectOnAction();
  const {handleLoadNext} = usePagination({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  });
  const {refreshing, onRefresh} = useRefresh({
    refresh: useCallback(async () => {
      await Promise.all([refetch(), refetchUserNotificationData()]);
    }, [refetch, refetchUserNotificationData]),
    isRefreshing: isFetching,
  });

  useEffect(() => {
    if (prevAsPrivilegedUserRef.current !== asPrivilegedUser) {
      prevAsPrivilegedUserRef.current = asPrivilegedUser;
      setUserSwitchScrollToTopIntent(Date.now());
    }
  }, [asPrivilegedUser]);

  const getNavButtons = useCallback(() => {
    if (enableSelection) {
      return (
        <View>
          <SeamailSelectionHeaderButtons
            items={fezList}
            selectedItems={selectedItems}
            onActionComplete={deselectOnAction}
          />
        </View>
      );
    }
    return (
      <View>
        <MaterialHeaderButtons>
          <Item
            title={'Search'}
            iconName={AppIcons.search}
            onPress={() => openPath(AppPaths.seamailSearch({forUser: asPrivilegedUser}))}
          />
          <SeamailFilterMenu />
          <SeamailListScreenActionsMenu />
        </MaterialHeaderButtons>
      </View>
    );
  }, [enableSelection, fezList, selectedItems, openPath, asPrivilegedUser, deselectOnAction]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
    if (enableSelection) {
      navigation.setOptions({title: `Selected: ${selectedItems.length}`});
    } else {
      navigation.setOptions({title: 'Seamail'});
    }
  }, [isFocused, closeFezSocket, navigation, getNavButtons, enableSelection, selectedItems.length]);

  /**
   * This operates more like an intent than a state. A link that asks for a filtered list (a notification, say) shows
   * exactly what it names, so filters selected earlier don't hide any of it. A link that asks for none leaves them.
   */
  useEffect(() => {
    const {onlyNew, chatCategory} = route.params ?? {};
    if (onlyNew === undefined && chatCategory === undefined) {
      return;
    }
    setSeamailOnlyNew(onlyNew);
    setSeamailFavorite(undefined);
    setSeamailChatCategories(chatCategory ? [chatCategory] : []);
  }, [route.params, setSeamailOnlyNew, setSeamailFavorite, setSeamailChatCategories]);

  // A first load that failed has no list to show; "No Results" would read as an empty inbox.
  if (!data && error) {
    return (
      <ErrorView
        message={'Unable to load Seamail.'}
        refreshing={refreshing}
        onRefresh={onRefresh}
        onRetry={onRefresh}
      />
    );
  }

  if (isLoading) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView>
      {enableSelection ? (
        <SelectionButtons items={fezList.map(fromFezData)} />
      ) : (
        currentUserID != null &&
        (hasTwitarrTeam || hasModerator || canAccessCommunitySupport) && (
          // For some reason, SegmentedButtons hates the flex in PaddedContentView.
          <View style={[commonStyles.paddingSmall]}>
            <SeamailAccountButtons />
          </View>
        )
      )}
      <SeamailFlatList
        fezList={fezList}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        onEndReached={handleLoadNext}
        onScrollThreshold={onScrollThreshold}
        hasNextPage={hasNextPage}
        handleLoadNext={handleLoadNext}
        scrollButtonRaised
        scrollToTopIntent={scrollToTopSignal ?? userSwitchScrollToTopIntent}
        orderKey={orderKey}
      />
      <SeamailFAB showLabel={showFabLabel} />
    </AppView>
  );
};
