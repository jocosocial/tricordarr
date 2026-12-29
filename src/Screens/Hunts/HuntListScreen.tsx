import type {StackScreenProps} from '@react-navigation/stack';
import type {AxiosError} from 'axios';
import React, {useCallback, useEffect} from 'react';
import {Text} from 'react-native-paper';

import {BaseFAB} from '#src/Components/Buttons/FloatingActionButtons/BaseFAB';
import {HuntHeaderButtons} from '#src/Components/Buttons/HeaderButtons/HuntHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {HuntListItem} from '#src/Components/Lists/Items/Hunts/HuntListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HuntLoadErrorView} from '#src/Components/Views/Hunts/HuntLoadErrorView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useCanManageHunts} from '#src/Hooks/Hunt/useCanManageHunts';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useEmptyListPane} from '#src/Navigation/Split/Panes';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useHuntsQuery} from '#src/Queries/Hunts/HuntQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {ErrorResponse} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.huntListScreen>;

/**
 * Catalog of puzzle hunts. Readable without login; call-in is gated on the puzzle screen. Users who can manage hunts also
 * create them here, including while pre-registration or a feature switch keeps players out.
 */
export const HuntListScreen = (props: Props) => {
  const canManageHunts = useCanManageHunts();

  return (
    <PreRegistrationScreen helpPath={AppPaths.huntHelp()} allowed={canManageHunts}>
      <DisabledFeatureScreen feature={SwiftarrFeature.hunts} urlPath={'/hunts'} onlyWhenOffForAll={canManageHunts}>
        <HuntListScreenInner {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

/**
 * Hunt catalog list with pull-to-refresh. On a tablet it is a list pane, and a hunt replaces it there with Back.
 */
const HuntListScreenInner = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const canManageHunts = useCanManageHunts();
  const {data, isLoading, error, refetch} = useHuntsQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const {commonStyles} = useStyles();
  // No hunts, or none that loaded: nothing to pick beside the list.
  useEmptyListPane(!isLoading && !data?.hunts.length);

  const getNavButtons = useCallback(
    () => <HuntHeaderButtons onHelp={() => openPath(AppPaths.huntHelp())} />,
    [openPath],
  );

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const createButton = canManageHunts && (
    <BaseFAB testID={'huntCreate-fab'} label={'New Hunt'} onPress={() => openPath(AppPaths.huntCreate())} />
  );

  if (isLoading) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  if (!data) {
    return (
      <HuntLoadErrorView
        resource={'hunts'}
        status={(error as AxiosError<ErrorResponse>)?.response?.status}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {/* Before the cruise Swiftarr can refuse a Hunt Manager the list and still let them create a hunt. */}
        {createButton}
      </HuntLoadErrorView>
    );
  }

  const hunts = data.hunts;

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        overScroll={canManageHunts}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {hunts.length === 0 ? (
          <PaddedContentView padTop={true}>
            <Text style={commonStyles.onBackground}>No puzzle hunts have been created.</Text>
          </PaddedContentView>
        ) : (
          <RowGroup>
            {hunts.map(hunt => (
              <HuntListItem key={hunt.huntID} hunt={hunt} />
            ))}
          </RowGroup>
        )}
      </ScrollingContentView>
      {createButton}
    </AppView>
  );
};
