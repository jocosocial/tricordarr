import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useState} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {PerformerTypeButtons} from '#src/Components/Buttons/SegmentedButtons/PerformerTypeButtons';
import {PerformerSearchBar} from '#src/Components/Search/PerformerSearchBar';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {PerformerType} from '#src/Queries/Performer/PerformerQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import type {PerformerHeaderData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.performerSearchScreen>;

export const PerformerSearchScreen = (props: Props) => {
  return (
    <DisabledFeatureScreen feature={SwiftarrFeature.performers} urlPath={'/performers'}>
      <PerformerSearchScreenInner {...props} />
    </DisabledFeatureScreen>
  );
};

const PerformerSearchScreenInner = ({navigation, route}: Props) => {
  const openPath = useOpenPath();
  const [performerType, setPerformerType] = useState<PerformerType>(route.params?.performerType || 'official');

  /**
   * Open the tapped performer's page.
   */
  const onPressPerformer = useCallback(
    (header: PerformerHeaderData) => {
      if (header.id) {
        openPath(AppPaths.performer(header.id));
      }
    },
    [openPath],
  );

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.performerHelp())} />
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
      <PaddedContentView padTop={true}>
        <PerformerTypeButtons performerType={performerType} setPerformerType={setPerformerType} />
      </PaddedContentView>
      <PerformerSearchBar performerType={performerType} onPress={onPressPerformer} />
    </AppView>
  );
};
