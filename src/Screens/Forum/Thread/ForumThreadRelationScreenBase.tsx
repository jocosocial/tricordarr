import React, {useCallback, useEffect, useState} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {ForumSelectionHeaderButtons} from '#src/Components/Buttons/HeaderButtons/ForumSelectionHeaderButtons';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {ForumThreadScreenSortMenu} from '#src/Components/Menus/Forum/ForumThreadScreenSortMenu';
import {AppView} from '#src/Components/Views/AppView';
import {ForumThreadsRelationsView} from '#src/Components/Views/Forum/ForumThreadsRelationsView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {useSelection} from '#src/Context/Contexts/SelectionContext';
import {SelectionProvider} from '#src/Context/Providers/SelectionProvider';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useScrollToTopSignal} from '#src/Hooks/List/useScrollToTopSignal';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useForumStackNavigation} from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import {useForumCategoriesQuery} from '#src/Queries/Forum/ForumCategoryQueries';
import type {ForumRelationQueryType} from '#src/Queries/Forum/ForumThreadRelationQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {CategoryData, ForumListData} from '#src/Structs/ControllerStructs';

interface ForumThreadRelationScreenBaseProps {
  /** Which list of threads this screen shows: favorites, owned, muted, recent or unread. */
  relationType: ForumRelationQueryType;
  /** Header title while nothing is selected. */
  title: string;
  /** The web UI's path for the same list, for the disabled-feature fallback. */
  urlPath: string;
  /** A category to limit the list to, as the web UI's `?cat=` does. */
  categoryID?: string;
}

/**
 * Shared screen for the lists of forum threads the user has a relationship with: favorites, owned, muted, recent and
 * unread. With `categoryID`, the list is limited to that category, which is how the web UI links to these lists.
 */
export const ForumThreadRelationScreenBase = (props: ForumThreadRelationScreenBaseProps) => {
  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpScreen={CommonStackComponents.forumCategoryHelpScreen}>
        <DisabledFeatureScreen
          feature={SwiftarrFeature.forums}
          urlPath={props.categoryID ? `${props.urlPath}?cat=${props.categoryID}` : props.urlPath}>
          <SelectionProvider>
            {props.categoryID ? (
              <ForumThreadRelationCategoryLoader {...props} categoryID={props.categoryID} />
            ) : (
              <ForumThreadRelationScreenInner {...props} />
            )}
          </SelectionProvider>
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </LoggedInScreen>
  );
};

/**
 * Finds the category in the cached category list before showing the list, so the unscoped list is never fetched.
 */
const ForumThreadRelationCategoryLoader = (props: ForumThreadRelationScreenBaseProps & {categoryID: string}) => {
  const {data, error, refetch} = useForumCategoriesQuery();
  const category = data?.find(candidate => candidate.categoryID.toLowerCase() === props.categoryID.toLowerCase());
  return (
    <LoadGateView
      data={category}
      error={error ?? (data && !category ? new Error('No such forum category') : null)}
      refetch={refetch}
      errorMessage={'Unable to load this forum category.'}>
      {loaded => <ForumThreadRelationScreenInner {...props} category={loaded} />}
    </LoadGateView>
  );
};

const ForumThreadRelationScreenInner = ({
  relationType,
  title,
  category,
}: ForumThreadRelationScreenBaseProps & {category?: CategoryData}) => {
  const navigation = useForumStackNavigation();
  const openPath = useOpenPath();
  const scrollToTopIntent = useScrollToTopSignal();
  const [forumListData, setForumListData] = useState<ForumListData[]>([]);
  const {setRefreshing} = useRefresh({});
  const {selectedItems, enableSelection} = useSelection();

  const getNavButtons = useCallback(() => {
    if (enableSelection) {
      return (
        <View>
          <ForumSelectionHeaderButtons
            setRefreshing={setRefreshing}
            categoryID={category?.categoryID}
            items={forumListData}
            selectedItems={selectedItems}
          />
        </View>
      );
    }
    return (
      <View>
        <MaterialHeaderButtons>
          <ForumThreadScreenSortMenu />
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.forumCategoryHelp())} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [enableSelection, setRefreshing, category?.categoryID, forumListData, selectedItems, openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
      title: enableSelection ? `Selected: ${selectedItems.length}` : title,
    });
  }, [getNavButtons, navigation, enableSelection, selectedItems.length, title]);

  return (
    <AppView>
      <ForumThreadsRelationsView
        relationType={relationType}
        category={category}
        title={category?.title}
        onDataChange={setForumListData}
        scrollToTopIntent={scrollToTopIntent}
      />
    </AppView>
  );
};
