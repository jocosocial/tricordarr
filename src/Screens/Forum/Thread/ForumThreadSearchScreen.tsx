import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {ForumThreadSearchBar} from '#src/Components/Search/ForumThreadSearchBar';
import {AppView} from '#src/Components/Views/AppView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useForumCategoryTitle} from '#src/Hooks/Forum/useForumCategoryTitle';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

export type Props = StackScreenProps<CommonStackParamList, CommonStackComponents.forumThreadSearchScreen>;

export const ForumThreadSearchScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpScreen={CommonStackComponents.forumThreadSearchHelpScreen}>
      <DisabledFeatureScreen feature={SwiftarrFeature.forums} urlPath={'/forums'}>
        <ForumThreadSearchScreenInner {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

const ForumThreadSearchScreenInner = ({route}: Props) => {
  const categoryID = route.params?.categoryID;
  const categoryTitle = useForumCategoryTitle(categoryID);
  return (
    <AppView>
      {categoryTitle && <ListTitleView title={categoryTitle} />}
      <ForumThreadSearchBar categoryID={categoryID} />
    </AppView>
  );
};
