import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React, {useMemo} from 'react';
import {View} from 'react-native';
import {replaceTriggerValues} from 'react-native-controlled-mentions';
import {KeyboardAvoidingView} from 'react-native-keyboard-controller';

import {ContentPostForm} from '#src/Components/Forms/ContentPostForm';
import {AppSnackbar} from '#src/Components/Snackbars/AppSnackbar';
import {AppView} from '#src/Components/Views/AppView';
import {ContentColumnView} from '#src/Components/Views/Content/ContentColumnView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {useClientSettings} from '#src/Context/Contexts/ClientSettingsContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {AppPaths} from '#src/Libraries/AppPaths';
import {createLogger} from '#src/Libraries/Logger';
import {postDataFromDetail} from '#src/Libraries/Moderation/Content';
import {ForumPostEditParamsSchema} from '#src/Navigation/RouteParams/ForumRouteParams';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useForumPostUpdateMutation} from '#src/Queries/Forum/ForumPostMutations';
import {useForumPostQuery} from '#src/Queries/Forum/ForumPostQueries';
import {useForumPostModerationQuery} from '#src/Queries/Moderation/ModerationQueries';
import {useUserProfileQuery} from '#src/Queries/User/UserQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {RouteParamsScreen} from '#src/Screens/Checkpoint/RouteParamsScreen';
import type {ImageUploadData, PostContentData, PostDetailData} from '#src/Structs/ControllerStructs';

const logger = createLogger('ForumPostEditScreen.tsx');

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.forumPostEditScreen>;

/**
 * Edit screen for a forum post. Loads the post by ID, so it can open from a link as well as from another screen.
 * A moderator edit loads the moderation payload instead, because it works for a deleted post.
 */
export const ForumPostEditScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpPath={AppPaths.forumThreadHelp()}>
      <RouteParamsScreen schema={ForumPostEditParamsSchema} urlPath={`/forumpost/edit/${props.route.params.postID}`}>
        <DisabledFeatureScreen
          feature={SwiftarrFeature.forums}
          urlPath={`/forumpost/edit/${props.route.params.postID}`}>
          <ForumPostEditLoaderByIntent {...props} />
        </DisabledFeatureScreen>
      </RouteParamsScreen>
    </PreRegistrationScreen>
  );
};

/**
 * Picks the moderator's or the author's loader from the `intent` route param.
 */
const ForumPostEditLoaderByIntent = (props: Props) => {
  const params = useRouteParamsValue(ForumPostEditParamsSchema);
  const Loader = params.intent === 'moderate' ? ForumPostEditModerationLoader : ForumPostEditLoader;
  return <Loader {...props} />;
};

/**
 * Loads the post and renders the edit form.
 */
const ForumPostEditLoader = (props: Props) => {
  const params = useRouteParamsValue(ForumPostEditParamsSchema);
  const {data, error, refetch} = useForumPostQuery(params.postID);
  return (
    <LoadGateView data={data} error={error} refetch={refetch} errorMessage={'Unable to load this post.'}>
      {detail => <ForumPostEditScreenInner {...props} postDetail={detail} />}
    </LoadGateView>
  );
};

/**
 * Loads the post's moderation payload and renders the edit form.
 */
const ForumPostEditModerationLoader = (props: Props) => {
  const params = useRouteParamsValue(ForumPostEditParamsSchema);
  const {data, error, refetch} = useForumPostModerationQuery(params.postID);
  return (
    <LoadGateView data={data?.forumPost} error={error} refetch={refetch} errorMessage={'Unable to load this post.'}>
      {detail => <ForumPostEditScreenInner {...props} postDetail={detail} />}
    </LoadGateView>
  );
};

/**
 * The form for editing a forum post, once the post has loaded.
 */
const ForumPostEditScreenInner = ({navigation, postDetail}: Props & {postDetail: PostDetailData}) => {
  const params = useRouteParamsValue(ForumPostEditParamsSchema);
  const postData = useMemo(() => postDataFromDetail(postDetail), [postDetail]);
  const postUpdateMutation = useForumPostUpdateMutation();
  const {maxForumPostImages} = useClientSettings();
  const {data: profilePublicData} = useUserProfileQuery();
  const {commonStyles} = useStyles();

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
        postID: postDetail.postID.toString(),
        postContentData: values,
        forumID: postDetail.forumID,
        moderation:
          params.intent === 'moderate' && profilePublicData
            ? {previousPost: postData, editor: profilePublicData.header}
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
    text: postData.text,
    images:
      postData.images?.map((fileName: string): ImageUploadData => {
        return {filename: fileName};
      }) || [],
    postAsModerator: false,
    postAsTwitarrTeam: false,
    postAsCommunitySupport: false,
  };

  // ContentPostForm doesn't cap itself, because a chat's composer spans the screen, so this one is put in the reading
  // column here.
  // AppView leaves the snackbar to this screen: drawn at the bottom of the content area, it sits
  // just above the composer and rides up with it when the keyboard opens instead of covering it.
  return (
    <AppView disableSnackbar={true}>
      <KeyboardAvoidingView style={commonStyles.flex} behavior={'padding'} automaticOffset>
        <View style={commonStyles.flex}>
          <ScrollingContentView isStack={false} clearBottomInset={false} />
          <AppSnackbar ignoreBottomInset={true} />
        </View>
        <ContentColumnView>
          <ContentPostForm
            onSubmit={onSubmit}
            enablePhotos={true}
            enableMentions={true}
            maxLength={2000}
            maxPhotos={maxForumPostImages}
            initialValues={initialValues}
          />
        </ContentColumnView>
      </KeyboardAvoidingView>
    </AppView>
  );
};
