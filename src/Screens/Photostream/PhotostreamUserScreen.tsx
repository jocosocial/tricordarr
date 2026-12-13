import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {PhotostreamActionsMenu} from '#src/Components/Menus/Photostream/PhotostreamActionsMenu';
import {getUserBylineString} from '#src/Components/Text/Tags/UserBylineTag';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {usePhotostreamUserQuery} from '#src/Queries/Photostream/PhotostreamQueries';
import {useUsersHeaderQuery} from '#src/Queries/Users/UsersQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {PhotostreamScreenBase} from '#src/Screens/Photostream/PhotostreamScreenBase';
import type {UserHeader} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, CommonStackComponents.photostreamUserScreen>;

export const PhotostreamUserScreen = (props: Props) => {
  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpScreen={CommonStackComponents.photostreamHelpScreen}>
        <DisabledFeatureScreen feature={SwiftarrFeature.photostream}>
          <PhotostreamUserLoader {...props} />
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </LoggedInScreen>
  );
};

/**
 * Loads the user's header by ID, from the cache the caller seeded, then renders their photos.
 */
const PhotostreamUserLoader = (props: Props) => {
  const {data, error, refetch} = useUsersHeaderQuery(props.route.params.userID);
  return (
    <LoadGateView data={data} error={error} refetch={refetch} errorMessage={'Unable to load this user.'}>
      {user => <PhotostreamUserScreenInner {...props} user={user} />}
    </LoadGateView>
  );
};

const PhotostreamUserScreenInner = ({navigation, route, user}: Props & {user: UserHeader}) => {
  const queryResult = usePhotostreamUserQuery(route.params.userID);
  const {scrollToTopIntent} = route.params;

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <PhotostreamActionsMenu />
        </MaterialHeaderButtons>
      </View>
    );
  }, []);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const titleView = <ListTitleView title={getUserBylineString(user, false, true, 'Photos by')} />;

  return (
    <PhotostreamScreenBase queryResult={queryResult} titleView={titleView} scrollToTopIntent={scrollToTopIntent} />
  );
};
