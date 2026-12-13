import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers, FormikProps} from 'formik';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {View} from 'react-native';
import {KeyboardAvoidingView} from 'react-native-keyboard-controller';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {ContentPostForm} from '#src/Components/Forms/ContentPostForm';
import {SeamailCreateForm} from '#src/Components/Forms/SeamailCreateForm';
import {AppSnackbar} from '#src/Components/Snackbars/AppSnackbar';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {InitialUsersGate} from '#src/Components/Views/Static/InitialUsersGate';
import {PostAsUserWarningView} from '#src/Components/Views/Warnings/PostAsUserWarningView';
import {useElevation} from '#src/Context/Contexts/ElevationContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {ElevationProvider} from '#src/Context/Providers/ElevationProvider';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {FezType} from '#src/Enums/FezType';
import {AppIcons} from '#src/Enums/Icons';
import {PrivilegedUserAccounts} from '#src/Enums/UserAccessLevel';
import {useKeyboardVerticalOffset} from '#src/Hooks/Keyboard/useKeyboardVerticalOffset';
import {useScrollToTopIntent} from '#src/Hooks/List/useScrollToTopIntent';
import {createLogger} from '#src/Libraries/Logger';
import {ChatStackScreenComponents} from '#src/Navigation/Stacks/Chat/ChatStackComponents';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useFezCreateMutation} from '#src/Queries/Fez/FezMutations';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {FezContentData, PostContentData, UserHeader} from '#src/Structs/ControllerStructs';
import type {SeamailFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, CommonStackComponents.seamailCreateScreen>;

const logger = createLogger('SeamailCreateScreen.tsx');

/**
 * Seamail composer. Prefilled participants arrive as `initialUserIDs` and are resolved from the user header cache.
 */
export const SeamailCreateScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpScreen={CommonStackComponents.seamailCreateHelpScreen}>
      <DisabledFeatureScreen feature={SwiftarrFeature.seamail} urlPath={'/seamail/create'}>
        <ElevationProvider initialElevation={props.route.params?.asPrivilegedUser}>
          <InitialUsersGate userIDs={props.route.params?.initialUserIDs}>
            {initialUsers => <SeamailCreateScreenInner {...props} initialUsers={initialUsers} />}
          </InitialUsersGate>
        </ElevationProvider>
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

// Chips: https://github.com/callstack/react-native-paper/issues/801
const SeamailCreateScreenInner = ({navigation, route, initialUsers}: Props & {initialUsers: UserHeader[]}) => {
  const seamailCreateFormRef = useRef<FormikProps<SeamailFormValues>>(null);
  const seamailPostFormRef = useRef<FormikProps<PostContentData>>(null);
  const fezMutation = useFezCreateMutation();
  const [seamailFormValid, setSeamailFormValid] = useState(false);
  const dispatchScrollToTop = useScrollToTopIntent();
  const {asPrivilegedUser} = useElevation();
  const {commonStyles} = useStyles();
  const keyboardVerticalOffset = useKeyboardVerticalOffset();

  const initialFormValues: SeamailFormValues = {
    fezType: FezType.open,
    info: '',
    initialUsers,
    maxCapacity: 0,
    minCapacity: 0,
    title: route.params?.initialTitle ?? '',
    createdByTwitarrTeam: asPrivilegedUser === PrivilegedUserAccounts.TwitarrTeam,
    createdByModerator: asPrivilegedUser === PrivilegedUserAccounts.moderator,
    createdByCommunitySupport: asPrivilegedUser === PrivilegedUserAccounts.CommunitySupport,
  };

  /**
   * Creates the seamail and its opening message in a single request. Swiftarr's
   * FezContentData.firstPost builds both server-side, so a lossy connection can no longer
   * leave behind an empty conversation the way the old create-then-post pair could (#533).
   */
  const onFezSubmit = useCallback(
    async (values: SeamailFormValues) => {
      const postValues = seamailPostFormRef.current?.values;
      if (!postValues) {
        logger.error('Post form ref undefined.');
        return;
      }
      const contentData: FezContentData = {
        ...values,
        initialUsers: values.initialUsers.map(u => u.userID),
        firstPost: {
          ...postValues,
          // Whatever we picked in the SeamailCreate is what should be set in the Post.
          postAsModerator: values.createdByModerator,
          postAsTwitarrTeam: values.createdByTwitarrTeam,
          postAsCommunitySupport: values.createdByCommunitySupport,
        },
      };
      try {
        const forUser = values.createdByTwitarrTeam
          ? 'TwitarrTeam'
          : values.createdByModerator
            ? 'moderator'
            : values.createdByCommunitySupport
              ? 'CommunitySupport'
              : undefined;
        // The mutation hook caches the new chat. The create response already carries the opening post in
        // members.posts, so priming the detail cache is enough -- no appendPost, which would double the counts.
        const response = await fezMutation.mutateAsync({fezContentData: contentData, forUser});
        dispatchScrollToTop(ChatStackScreenComponents.seamailListScreen);
        navigation.replace(CommonStackComponents.seamailChatScreen, {
          fezID: response.data.fezID,
          asPrivilegedUser,
        });
      } catch {
        // useTokenAuthMutation raises the error snackbar at the hook level. Swallow the
        // rejection so it doesn't escape into Formik's submit handling.
      }
    },
    [fezMutation, dispatchScrollToTop, navigation, asPrivilegedUser],
  );

  /**
   * The composer's own Formik never submits: its button triggers the seamail form instead,
   * which owns the single create request. This only releases the submitting flag.
   */
  const onPostSubmit = useCallback(async (_values: PostContentData, formikBag: FormikHelpers<PostContentData>) => {
    formikBag.setSubmitting(false);
  }, []);

  // Handler to trigger the chain of events needed to complete this screen.
  const onSubmit = useCallback(() => {
    seamailCreateFormRef.current?.submitForm().catch(error => logger.error('Failed to submit seamail', error));
  }, []);

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item
            title={'Help'}
            iconName={AppIcons.help}
            onPress={() => navigation.push(CommonStackComponents.seamailCreateHelpScreen)}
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
            <SeamailCreateForm
              formRef={seamailCreateFormRef}
              onSubmit={onFezSubmit}
              initialValues={initialFormValues}
              onValidationChange={setSeamailFormValid}
              showPostAsOptions={false}
            />
          </ScrollingContentView>
          <AppSnackbar ignoreBottomInset={true} />
        </View>
        <ContentPostForm
          formRef={seamailPostFormRef}
          overrideSubmitting={fezMutation.isPending}
          onPress={onSubmit}
          onSubmit={onPostSubmit}
          enablePhotos={false}
          disabled={!seamailFormValid}
        />
      </KeyboardAvoidingView>
    </AppView>
  );
};
