import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers, FormikProps} from 'formik';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {View} from 'react-native';
import {replaceTriggerValues} from 'react-native-controlled-mentions';
import {KeyboardAvoidingView} from 'react-native-keyboard-controller';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {ContentPostForm} from '#src/Components/Forms/ContentPostForm';
import {ForumCreateForm} from '#src/Components/Forms/Forum/ForumCreateForm';
import {AppSnackbar} from '#src/Components/Snackbars/AppSnackbar';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {PostAsUserWarningView} from '#src/Components/Views/Warnings/PostAsUserWarningView';
import {useClientSettings} from '#src/Context/Contexts/ClientSettingsContext';
import {useElevation} from '#src/Context/Contexts/ElevationContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {ElevationProvider} from '#src/Context/Providers/ElevationProvider';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useKeyboardVerticalOffset} from '#src/Hooks/Keyboard/useKeyboardVerticalOffset';
import {useScrollToTopIntent} from '#src/Hooks/List/useScrollToTopIntent';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {AppPaths} from '#src/Libraries/AppPaths';
import {createLogger} from '#src/Libraries/Logger';
import {ForumThreadCreateParamsSchema} from '#src/Navigation/RouteParams/ForumRouteParams';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useForumCreateMutation} from '#src/Queries/Forum/ForumThreadMutationQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {RouteParamsScreen} from '#src/Screens/Checkpoint/RouteParamsScreen';
import type {ForumCreateData, ForumData, PostContentData} from '#src/Structs/ControllerStructs';
import type {ForumThreadValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.forumThreadCreateScreen>;

const logger = createLogger('ForumThreadCreateScreen.tsx');

/**
 * The form for starting a thread in a category. Wraps the form in the route-params gate.
 */
export const ForumThreadCreateScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpScreen={CommonStackComponents.forumThreadCreateHelpScreen}>
      <RouteParamsScreen
        schema={ForumThreadCreateParamsSchema}
        urlPath={`/forums/${props.route.params.categoryId}/createForum`}>
        <DisabledFeatureScreen
          feature={SwiftarrFeature.forums}
          urlPath={`/forums/${props.route.params.categoryId}/createForum`}>
          <ElevationProvider>
            <ForumThreadCreateScreenInner {...props} />
          </ElevationProvider>
        </DisabledFeatureScreen>
      </RouteParamsScreen>
    </PreRegistrationScreen>
  );
};

/**
 * The new thread form for the category in the route params.
 */
const ForumThreadCreateScreenInner = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const params = useRouteParamsValue(ForumThreadCreateParamsSchema);
  const forumFormRef = useRef<FormikProps<ForumThreadValues>>(null);
  const postFormRef = useRef<FormikProps<PostContentData>>(null);
  const [forumFormValid, setForumFormValid] = useState(false);
  const forumCreateMutation = useForumCreateMutation();
  const {maxForumPostImages} = useClientSettings();
  const {asPrivilegedUser} = useElevation();
  const dispatchScrollToTop = useScrollToTopIntent();
  // Use a ref to store the created forum data immediately (synchronously) to avoid race condition
  const createdForumRef = useRef<ForumData | null>(null);
  const {commonStyles} = useStyles();
  const keyboardVerticalOffset = useKeyboardVerticalOffset();

  const onForumSubmit = (values: ForumThreadValues, formikHelpers: FormikHelpers<ForumThreadValues>) => {
    if (!postFormRef.current) {
      logger.error('Post form ref undefined.');
      formikHelpers.setSubmitting(false);
      return;
    }
    // Whatever we picked in the Forum is what should be set in the Post.
    // Forum doesn't take these params and keys off of the first post.
    void postFormRef.current.setFieldValue('postAsModerator', values.postAsModerator);
    void postFormRef.current.setFieldValue('postAsTwitarrTeam', values.postAsTwitarrTeam);
    void postFormRef.current.setFieldValue('postAsCommunitySupport', values.postAsCommunitySupport);
    postFormRef.current.values.text = replaceTriggerValues(postFormRef.current.values.text, ({name}) => `@${name}`);
    const forumData: ForumCreateData = {
      title: values.title,
      firstPost: postFormRef.current.values,
    };
    forumCreateMutation.mutate(
      {
        forumCreateData: forumData,
        categoryId: params.categoryId,
      },
      {
        onSuccess: response => {
          // Store in ref immediately (synchronously) to avoid race condition
          createdForumRef.current = response.data;
          // Use ref instead of response.data to avoid race condition - ref is set synchronously
          const createdForum = createdForumRef.current;
          if (createdForum) {
            dispatchScrollToTop(CommonStackComponents.forumCategoryScreen);
            openPath(AppPaths.forumThread(createdForum.forumID, {asPrivilegedUser}), {mode: 'replace'});
          }
        },
        onSettled: () => formikHelpers.setSubmitting(false),
      },
    );
  };

  const onPostSubmit = async (_values: PostContentData, formikBag: FormikHelpers<PostContentData>) => {
    formikBag.setSubmitting(false);
  };

  // Handler to trigger the chain of events needed to complete this screen.
  const onSubmit = () => {
    forumFormRef.current?.submitForm().catch(error => logger.error('Failed to submit forum thread', error));
  };

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item
            title={'Help'}
            iconName={AppIcons.help}
            onPress={() => navigation.push(CommonStackComponents.forumThreadCreateHelpScreen)}
          />
        </MaterialHeaderButtons>
      </View>
    );
  }, [navigation]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  // AppView leaves the snackbar to this screen: drawn at the bottom of the content area, it sits
  // just above the composer and rides up with it when the keyboard opens instead of covering it.
  return (
    <AppView disableSnackbar={true}>
      <PostAsUserWarningView />
      <KeyboardAvoidingView
        style={commonStyles.flex}
        behavior={'padding'}
        keyboardVerticalOffset={keyboardVerticalOffset}>
        <View style={commonStyles.flex}>
          <ScrollingContentView isStack={true} clearBottomInset={false}>
            <ForumCreateForm onSubmit={onForumSubmit} formRef={forumFormRef} onValidationChange={setForumFormValid} />
          </ScrollingContentView>
          <AppSnackbar ignoreBottomInset={true} />
        </View>
        <ContentPostForm
          onSubmit={onPostSubmit}
          formRef={postFormRef}
          overrideSubmitting={forumCreateMutation.isPending}
          onPress={onSubmit}
          enablePhotos={true}
          enableMentions={true}
          maxLength={2000}
          maxPhotos={maxForumPostImages}
          disabled={!forumFormValid}
        />
      </KeyboardAvoidingView>
    </AppView>
  );
};
