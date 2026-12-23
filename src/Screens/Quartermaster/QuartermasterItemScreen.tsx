import type {StackScreenProps} from '@react-navigation/stack';
import {formatDistanceToNow} from 'date-fns';
import React, {useCallback, useEffect, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {ScaledImageCard} from '#src/Components/Cards/ScaledImageCard';
import {AppChip} from '#src/Components/Chips/AppChip';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {UserListItem} from '#src/Components/Lists/Items/User/UserListItem';
import {GroupContentRow, RowGroup} from '#src/Components/Lists/RowGroup';
import {QuartermasterItemActionsMenu} from '#src/Components/Menus/Quartermaster/QuartermasterItemActionsMenu';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {BaseWarningView} from '#src/Components/Views/Warnings/BaseWarningView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {ContentModerationStatus} from '#src/Enums/ContentModerationStatus';
import {AppIcons} from '#src/Enums/Icons';
import {ContentModerationStatusHelpers} from '#src/Helpers/Enums/ContentModerationStatusHelpers';
import {QuartermasterCategoryHelpers} from '#src/Helpers/Enums/QuartermasterCategoryHelpers';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useQuartermasterViewer} from '#src/Hooks/Quartermaster/useQuartermasterViewer';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useUserCacheReducer} from '#src/Hooks/User/useUserCacheReducer';
import {AppPaths} from '#src/Libraries/AppPaths';
import {
  canInteractWithQuartermasterItem,
  canMessageQuartermasterOwner,
  getQuartermasterSeamailSubject,
  isRestrictedQuartermasterItem,
} from '#src/Libraries/Quartermaster/QuartermasterAccess';
import {guessDeckNumber} from '#src/Libraries/Ship';
import {joinHeaderUserIDs} from '#src/Libraries/Users/UserIDList';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useQuartermasterItemQuery} from '#src/Queries/Quartermaster/QuartermasterQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.quartermasterItemScreen>;

/**
 * Detail screen for a Quartermastarr item, wrapped in the standard checkpoints.
 */
export const QuartermasterItemScreen = (props: Props) => {
  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpPath={AppPaths.quartermasterHelp()}>
        <DisabledFeatureScreen
          feature={SwiftarrFeature.quartermaster}
          urlPath={`/quartermaster/${props.route.params.itemID}`}>
          <QuartermasterItemScreenInner {...props} />
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </LoggedInScreen>
  );
};

/**
 * Detail view of one item: name, category, photo, description, location, and owner. A Seamail
 * button for the owner and the actions menu (Edit/Delete for your own items) are in the header.
 */
const QuartermasterItemScreenInner = ({navigation, route}: Props) => {
  const openPath = useOpenPath();
  const {primeHeaders} = useUserCacheReducer();
  const {itemID} = route.params;
  const {commonStyles} = useStyles();
  const viewer = useQuartermasterViewer();
  const {data: item, refetch, isLoading} = useQuartermasterItemQuery(itemID);
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});

  const styles = useMemo(
    () =>
      StyleSheet.create({
        header: {
          ...commonStyles.flexRow,
          ...commonStyles.alignItemsCenter,
          ...commonStyles.gapSmall,
        },
      }),
    [commonStyles],
  );

  const canMessage =
    !!item && canMessageQuartermasterOwner(item, viewer) && canInteractWithQuartermasterItem(item, viewer);

  /**
   * Header buttons: Seamail the owner (when allowed), then the actions menu.
   */
  const getNavButtons = useCallback(() => {
    if (!item) {
      return null;
    }
    return (
      <View>
        <MaterialHeaderButtons>
          {canMessage && item.owner && (
            <Item
              title={'Send Seamail'}
              iconName={AppIcons.seamail}
              onPress={() => {
                primeHeaders([item.owner!]);
                openPath(
                  AppPaths.seamailCreate({
                    initialUserIDs: joinHeaderUserIDs([item.owner!]),
                    initialTitle: getQuartermasterSeamailSubject(item),
                  }),
                );
              }}
            />
          )}
          <QuartermasterItemActionsMenu item={item} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [item, canMessage, primeHeaders, openPath]);

  useEffect(() => {
    navigation.setOptions({headerRight: getNavButtons});
  }, [navigation, getNavButtons]);

  if (isLoading || !item) {
    return (
      <AppView>
        <LoadingView refreshing={refreshing} onRefresh={onRefresh} />
      </AppView>
    );
  }

  // Only items with a location the ship map can place get a map link.
  const onLocationPress =
    item.location && guessDeckNumber(item.location) !== undefined
      ? () => openPath(AppPaths.map({location: item.location}))
      : undefined;
  const restricted = isRestrictedQuartermasterItem(item);
  const locked = item.moderationStatus === ContentModerationStatus.locked;

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        overScroll={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <BaseWarningView
          variant={'grey'}
          message={QuartermasterCategoryHelpers.getBannerText(item.category)}
          messageStyle={commonStyles.bold}
        />
        {(locked || restricted) && (
          <PaddedContentView padTop={true}>
            {locked && (
              <View style={styles.header}>
                <AppChip compact={true} icon={AppIcons.locked}>
                  {ContentModerationStatusHelpers.getLabel(ContentModerationStatus.locked)}
                </AppChip>
              </View>
            )}
            {restricted && !locked && (
              <Text variant={'labelMedium'}>{ContentModerationStatusHelpers.getLabel(item.moderationStatus)}</Text>
            )}
          </PaddedContentView>
        )}
        <RowGroup>
          <DataFieldListItem title={'Name'} description={item.itemName} />
          <DataFieldListItem
            title={'Location'}
            description={item.location || 'Not specified'}
            onPress={onLocationPress}
            chevron={!!onLocationPress}
          />
          <DataFieldListItem
            inline={true}
            title={'Updated At'}
            description={formatDistanceToNow(new Date(item.lastModificationTime), {addSuffix: true})}
          />
        </RowGroup>
        {item.itemDescription ? (
          <RowGroup title={'Description'}>
            <GroupContentRow>
              <Text>{item.itemDescription}</Text>
            </GroupContentRow>
          </RowGroup>
        ) : null}
        <RowGroup title={'Posted by'}>
          {item.owner ? (
            <UserListItem userHeader={item.owner} onPress={() => openPath(AppPaths.userProfile(item.owner!.userID))} />
          ) : (
            <DataFieldListItem description={'Anonymous -- use the location to find them.'} />
          )}
        </RowGroup>
        {item.image && (
          <PaddedContentView padTop={true}>
            <ScaledImageCard path={item.image} />
          </PaddedContentView>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
