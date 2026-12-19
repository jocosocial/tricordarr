import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {ForumThreadSearchBar} from '#src/Components/Search/ForumThreadSearchBar';
import {AppView} from '#src/Components/Views/AppView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useCategoryData} from '#src/Hooks/Forum/useCategoryData';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {AppPaths} from '#src/Libraries/AppPaths';
import {ForumThreadSearchParamsSchema} from '#src/Navigation/RouteParams/ForumRouteParams';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

export type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.forumThreadSearchScreen>;

/**
 * Thread search, optionally limited to a category.
 */
export const ForumThreadSearchScreen = () => {
  return (
    <PreRegistrationScreen helpPath={AppPaths.forumThreadSearchHelp()}>
      <DisabledFeatureScreen feature={SwiftarrFeature.forums} urlPath={'/forums'}>
        <ForumThreadSearchScreenInner />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

/**
 * The thread search form and results, scoped by the route params.
 */
const ForumThreadSearchScreenInner = () => {
  const params = useRouteParamsValue(ForumThreadSearchParamsSchema);
  const categoryID = params.categoryID;
  const category = useCategoryData(categoryID);
  return (
    <AppView>
      {category && <ListTitleView title={category.title} />}
      <ForumThreadSearchBar categoryID={categoryID} />
    </AppView>
  );
};
