import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {SeamailEditForm} from '#src/Components/Forms/SeamailEditForm';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useFezData} from '#src/Hooks/Fez/useFezData';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useFezUpdateMutation} from '#src/Queries/Fez/FezMutations';
import {useUserProfileQuery} from '#src/Queries/User/UserQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {ForumThreadValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.seamailEditScreen>;

export const SeamailEditScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpScreen={CommonStackComponents.seamailHelpScreen}>
      <DisabledFeatureScreen feature={SwiftarrFeature.seamail} urlPath={`/seamail/${props.route.params.fezID}/edit`}>
        <SeamailEditScreenInner {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

const SeamailEditScreenInner = ({route, navigation}: Props) => {
  const openPath = useOpenPath();
  const {fezData, error, refetch} = useFezData({fezID: route.params.fezID});
  const updateMutation = useFezUpdateMutation();
  const {data: profilePublicData} = useUserProfileQuery();

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.seamailHelp())} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  /**
   * Submit the edited seamail title, then go back. The mutation hook patches the fez caches and, for
   * a moderator edit, the fez moderation cache.
   */
  const onSubmit = (values: ForumThreadValues, helpers: FormikHelpers<ForumThreadValues>) => {
    if (!fezData) {
      return;
    }

    updateMutation.mutate(
      {
        fezID: route.params.fezID,
        fezContentData: {
          fezType: fezData.fezType,
          title: values.title,
          info: '',
          minCapacity: 0,
          maxCapacity: 0,
          initialUsers: [],
        },
        moderation:
          route.params.intent === 'moderate' && profilePublicData
            ? {previousFez: fezData, editor: profilePublicData.header}
            : undefined,
      },
      {
        onSuccess: () => {
          navigation.goBack();
        },
        onSettled: () => helpers.setSubmitting(false),
      },
    );
  };

  // A seamail the user isn't in fails to load, which a link to this screen can reach.
  return (
    <LoadGateView data={fezData} error={error} refetch={refetch} errorMessage={'Unable to load this seamail.'}>
      {fez => (
        <AppView>
          <ScrollingContentView isStack={true}>
            <SeamailEditForm fez={fez} onSubmit={onSubmit} />
          </ScrollingContentView>
        </AppView>
      )}
    </LoadGateView>
  );
};
