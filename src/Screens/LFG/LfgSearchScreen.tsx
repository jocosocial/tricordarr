import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {LFGSearchBar} from '#src/Components/Search/LFGSearchBar';
import {AppView} from '#src/Components/Views/AppView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {AppPaths} from '#src/Libraries/AppPaths';
import {LfgSearchParamsSchema} from '#src/Navigation/RouteParams/LfgRouteParams';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {LfgStackComponents, LfgStackParamList} from '#src/Navigation/Stacks/Lfg/LfgStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {RouteParamsScreen} from '#src/Screens/Checkpoint/RouteParamsScreen';
import type {LfgListEndpoint} from '#src/Types';

type Props = StackScreenProps<LfgStackParamList, typeof LfgStackComponents.lfgSearchScreen>;

// Matches the labels in LfgFilterMenu's source group.
const sourceLabels: Record<LfgListEndpoint, string> = {
  all: 'All',
  joined: 'Joined',
  owner: 'Owned',
  former: 'Former',
};

/**
 * Search over one LFG list. Wraps the search in the route-params gate.
 */
export const LfgSearchScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpScreen={CommonStackComponents.lfgHelpScreen}>
      <RouteParamsScreen schema={LfgSearchParamsSchema} urlPath={'/lfg'}>
        <DisabledFeatureScreen feature={SwiftarrFeature.friendlyfez} urlPath={'/lfg'}>
          <LfgSearchScreenInner {...props} />
        </DisabledFeatureScreen>
      </RouteParamsScreen>
    </PreRegistrationScreen>
  );
};

/**
 * The LFG search bar and results for the list in the route params.
 */
const LfgSearchScreenInner = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const params = useRouteParamsValue(LfgSearchParamsSchema);
  const getTitle = () => {
    if (params.endpoint) {
      return `Search ${sourceLabels[params.endpoint]} LFGs`;
    }
    return 'Search LFGs';
  };

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.lfgHelp())} />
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
    <AppView>
      <ListTitleView title={getTitle()} />
      <LFGSearchBar endpoint={params.endpoint} />
    </AppView>
  );
};
