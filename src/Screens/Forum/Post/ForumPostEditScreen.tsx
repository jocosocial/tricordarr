import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React from 'react';
import {View} from 'react-native';
import {replaceTriggerValues} from 'react-native-controlled-mentions';
import {KeyboardAvoidingView} from 'react-native-keyboard-controller';

import {ContentPostForm} from '#src/Components/Forms/ContentPostForm';
import {AppSnackbar} from '#src/Components/Snackbars/AppSnackbar';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useClientSettings} from '#src/Context/Contexts/ClientSettingsContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useKeyboardVerticalOffset} from '#src/Hooks/Keyboard/useKeyboardVerticalOffset';
import {createLogger} from '#src/Libraries/Logger';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useForumPostUpdateMutation} from '#src/Queries/Forum/ForumPostMutations';
import {useUserProfileQuery} from '#src/Queries/User/UserQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {ImageUploadData, PostContentData} from '#src/Structs/ControllerStructs';

const logger = createLogger('ForumPostEditScreen.tsx');

type Props = StackScreenProps<CommonStackParamList, CommonStackComponents.forumPostEditScreen>;

export const ForumPostEditScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpScreen={CommonStackComponents.forumThreadHelpScreen}>
      <DisabledFeatureScreen
        feature={SwiftarrFeature.forums}
        urlPath={`/forumpost/edit/${props.route.params.postData.postID}`}>
        <ForumPostEditScreenInner {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

const ForumPostEditScreenInner = ({route, navigation}: Props) => {
  const postUpdateMutation = useForumPostUpdateMutation();
  const {maxForumPostImages} = useClientSettings();
  const {data: profilePublicData} = useUserProfileQuery();
  const {commonStyles} = useStyles();
  const keyboardVerticalOffset = useKeyboardVerticalOffset();

  /**
   * Submit the edited post, then go back. The mutation hook patches the forum caches and, for a
   * moderator edit, the forum-post moderation cache.
   *
   * Awaits the mutation so Formik holds isSubmitting (and the submit button stays disabled)
   * for the full round trip. See #533.
   */
  const onSubmit = async (values: PostContentData, _helpers: FormikHelpers<PostContentData>) => {
    values.text = replaceTriggerValues(values.text, ({name}) => `@${name}`);
    try {
      await postUpdateMutation.mutateAsync({
        postID: route.params.postData.postID.toString(),
        postContentData: values,
        forumID: route.params.forumID,
        moderation:
          route.params.intent === 'moderate' && profilePublicData
            ? {previousPost: route.params.postData, editor: profilePublicData.header}
            : undefined,
      });
      navigation.goBack();
    } catch (error) {
      // The error snackbar is raised by useTokenAuthMutation's onError. Swallow here so the
      // rejection doesn't escape into Formik's submit handling.
      logger.error('Forum post update failed.', error);
    }
  };

  const initialValues: PostContentData = {
    text: route.params.postData.text,
    images:
      route.params.postData.images?.map((fileName: string): ImageUploadData => {
        return {filename: fileName};
      }) || [],
    postAsModerator: false,
    postAsTwitarrTeam: false,
    postAsCommunitySupport: false,
  };

  // AppView leaves the snackbar to this screen: drawn at the bottom of the content area, it sits
  // just above the composer and rides up with it when the keyboard opens instead of covering it.
  return (
    <AppView disableSnackbar={true}>
      <KeyboardAvoidingView
        style={commonStyles.flex}
        behavior={'padding'}
        keyboardVerticalOffset={keyboardVerticalOffset}>
        <View style={commonStyles.flex}>
          <ScrollingContentView isStack={false} clearBottomInset={false} />
          <AppSnackbar ignoreBottomInset={true} />
        </View>
        <ContentPostForm
          onSubmit={onSubmit}
          enablePhotos={true}
          enableMentions={true}
          maxLength={2000}
          maxPhotos={maxForumPostImages}
          initialValues={initialValues}
        />
      </KeyboardAvoidingView>
    </AppView>
  );
};
