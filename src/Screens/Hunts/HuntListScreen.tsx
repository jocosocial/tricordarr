import type {StackScreenProps} from '@react-navigation/stack';
import type {AxiosError} from 'axios';
import React, {useCallback, useEffect} from 'react';
import {Divider, Text} from 'react-native-paper';

import {HuntHeaderButtons} from '#src/Components/Buttons/HeaderButtons/HuntHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {HuntListItem} from '#src/Components/Lists/Items/Hunts/HuntListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HuntLoadErrorView} from '#src/Components/Views/Hunts/HuntLoadErrorView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {MainStackComponents, MainStackParamList} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {useHuntsQuery} from '#src/Queries/Hunts/HuntQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {MaintenanceModeScreen} from '#src/Screens/Checkpoint/MaintenanceModeScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {ErrorResponse} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<MainStackParamList, typeof MainStackComponents.huntListScreen>;

/**
 * Catalog of puzzle hunts. Readable without login; call-in is gated on the puzzle screen.
 */
export const HuntListScreen = (props: Props) => {
  return (
    <MaintenanceModeScreen>
      <PreRegistrationScreen helpScreen={CommonStackComponents.huntHelpScreen}>
        <DisabledFeatureScreen feature={SwiftarrFeature.hunts} urlPath={'/hunts'}>
          <HuntListScreenInner {...props} />
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </MaintenanceModeScreen>
  );
};

/**
 * Hunt catalog list with pull-to-refresh.
 */
const HuntListScreenInner = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const {data, isLoading, error, refetch} = useHuntsQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const {commonStyles} = useStyles();

  const getNavButtons = useCallback(
    () => <HuntHeaderButtons onHelp={() => openPath(AppPaths.huntHelp())} />,
    [openPath],
  );

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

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
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      />
    );
  }

  const hunts = data.hunts;

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {hunts.length === 0 ? (
          <PaddedContentView padTop={true}>
            <Text style={commonStyles.onBackground}>No puzzle hunts have been created.</Text>
          </PaddedContentView>
        ) : (
          <ListSection>
            {hunts.map((hunt, index) => (
              <React.Fragment key={hunt.huntID}>
                {index === 0 && <Divider bold={true} />}
                <HuntListItem hunt={hunt} />
                <Divider bold={true} />
              </React.Fragment>
            ))}
          </ListSection>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
