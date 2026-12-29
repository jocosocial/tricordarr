import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {PerformerHeaderButtons} from '#src/Components/Buttons/HeaderButtons/PerformerHeaderButtons';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {PerformerSelfCreateForm} from '#src/Components/Forms/Performer/PerformerSelfCreateForm';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {NoticeView} from '#src/Components/Views/Static/NoticeView';
import {useErrorHandler} from '#src/Context/Contexts/ErrorHandlerContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useCanManageOwnPerformer} from '#src/Hooks/Performer/useCanManageOwnPerformer';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {usePerformerSelfQuery} from '#src/Queries/Performer/PerformerQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import {PerformerScreenBase} from '#src/Screens/Performer/PerformerScreenBase';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.performerSelfScreen>;

/**
 * The user's own performer profile, or the form to create it when they have none and may create one here. The new profile
 * isn't attached to an event. TwitarrTeam can link it to events later.
 */
export const PerformerSelfScreen = (props: Props) => {
  return (
    <LoggedInScreen>
      <DisabledFeatureScreen feature={SwiftarrFeature.performers} urlPath={'/performer/shadow/self'}>
        <PerformerSelfScreenInner {...props} />
      </DisabledFeatureScreen>
    </LoggedInScreen>
  );
};

const PerformerSelfScreenInner = ({navigation}: Props) => {
  const canManageOwnPerformer = useCanManageOwnPerformer();
  const openPath = useOpenPath();
  const {data, error, refetch} = usePerformerSelfQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const {setHasUnsavedWork} = useErrorHandler();
  const {theme} = useAppTheme();
  // The server returns an empty profile (no id) when the user hasn't made one yet.
  const performerID = data?.header.id;

  const getHeaderButtons = useCallback(
    () =>
      performerID ? (
        <PerformerHeaderButtons performerData={data} performerID={performerID} />
      ) : (
        <View>
          <MaterialHeaderButtons>
            <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.performerHelp())} />
          </MaterialHeaderButtons>
        </View>
      ),
    [data, openPath, performerID],
  );

  useEffect(() => {
    navigation.setOptions({
      headerRight: getHeaderButtons,
    });
  }, [navigation, getHeaderButtons]);

  /** The new profile takes the form's place without leaving the screen, which is what usually clears this. */
  const onCreated = () => setHasUnsavedWork(false);

  // A failed load must not read as "no profile", which would offer to create one.
  return (
    <LoadGateView data={data} error={error} refetch={refetch} errorMessage={'Unable to load your performer profile.'}>
      {performer =>
        performer.header.id ? (
          <PerformerScreenBase performerData={performer} onRefresh={onRefresh} refreshing={refreshing} />
        ) : (
          <NoAccessScreen hasAccess={canManageOwnPerformer}>
            <AppView>
              <ScrollingContentView isStack={true}>
                <PaddedContentView padTop={true}>
                  <NoticeView
                    icon={AppIcons.error}
                    title={'Only for Shadow Event hosts'}
                    message={
                      'Create a performer profile only if you are hosting a Shadow Event. If you just want to attend events, this is not for you. It is separate from your user profile and not publicly linked to it. The TwitarrTeam can attach it to the events you’ll be running.'
                    }
                    backgroundColor={theme.colors.twitarrYellow}
                    textColor={theme.colors.onTwitarrYellow}
                    testID={'performerSelfHostsOnly-notice'}
                  />
                </PaddedContentView>
                <PerformerSelfCreateForm onCreated={onCreated} />
              </ScrollingContentView>
            </AppView>
          </NoAccessScreen>
        )
      }
    </LoadGateView>
  );
};
