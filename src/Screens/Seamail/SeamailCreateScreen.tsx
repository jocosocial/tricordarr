import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers, FormikProps} from 'formik';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {View} from 'react-native';
import {KeyboardAvoidingView} from 'react-native-keyboard-controller';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {ContentPostForm} from '#src/Components/Forms/ContentPostForm';
import {SeamailCreateForm} from '#src/Components/Forms/SeamailCreateForm';
import {AppSnackbar} from '#src/Components/Snackbars/AppSnackbar';
import {AppView} from '#src/Components/Views/AppView';
import {ContentColumnView} from '#src/Components/Views/Content/ContentColumnView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {FezOutboxEditGate} from '#src/Components/Views/Static/FezOutboxEditGate';
import {InitialUsersGate} from '#src/Components/Views/Static/InitialUsersGate';
import {PostAsUserWarningView} from '#src/Components/Views/Warnings/PostAsUserWarningView';
import {useElevation} from '#src/Context/Contexts/ElevationContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {ElevationProvider} from '#src/Context/Providers/ElevationProvider';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {FezType} from '#src/Enums/FezType';
import {AppIcons} from '#src/Enums/Icons';
import {PrivilegedUserAccounts} from '#src/Enums/UserAccessLevel';
import {useFezOfflineSubmit} from '#src/Hooks/Fez/useFezOutbox';
import {usePendingContentEnabled} from '#src/Hooks/Outbox/useOutbox';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useIdempotencyKey} from '#src/Hooks/Util/useIdempotencyKey';
import {AppPaths} from '#src/Libraries/AppPaths';
import {createLogger} from '#src/Libraries/Logger';
import {getFezContentFingerprint} from '#src/Libraries/Network/IdempotencyKey';
import {isHttpConflictError, isUnansweredError} from '#src/Libraries/Network/Retry';
import type {FezCreateOutboxItem} from '#src/Libraries/Outbox/OutboxSchema';
import {getChatMentionCandidates, getMentionPlainText} from '#src/Libraries/Users/MentionCandidates';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useFezCreateMutation} from '#src/Queries/Fez/FezMutations';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {FezContentData, PostContentData, UserHeader} from '#src/Structs/ControllerStructs';
import type {SeamailFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.seamailCreateScreen>;

const logger = createLogger('SeamailCreateScreen.tsx');

/**
 * Seamail composer. Prefilled participants arrive as `initialUserIDs` and are resolved from the user header cache.
 * With `outboxID` it reopens a Seamail that was queued or drafted and never sent.
 */
export const SeamailCreateScreen = (props: Props) => {
  const outboxID = props.route.params?.outboxID;
  return (
    <PreRegistrationScreen helpPath={AppPaths.seamailCreateHelp()}>
      <DisabledFeatureScreen feature={SwiftarrFeature.seamail} urlPath={'/seamail/create'}>
        <ElevationProvider initialElevation={props.route.params?.asPrivilegedUser}>
          {outboxID ? (
            <FezOutboxEditGate outboxID={outboxID}>
              {item => <SeamailCreateScreenInner {...props} initialUsers={item.users} outboxItem={item} />}
            </FezOutboxEditGate>
          ) : (
            <InitialUsersGate userIDs={props.route.params?.initialUserIDs}>
              {initialUsers => <SeamailCreateScreenInner {...props} initialUsers={initialUsers} />}
            </InitialUsersGate>
          )}
        </ElevationProvider>
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

// Chips: https://github.com/callstack/react-native-paper/issues/801
interface SeamailCreateScreenInnerProps extends Props {
  initialUsers: UserHeader[];
  /** An unsent Seamail to reopen. Its subject, participants and message prefill the form. */
  outboxItem?: FezCreateOutboxItem;
}

const SeamailCreateScreenInner = ({navigation, route, initialUsers, outboxItem}: SeamailCreateScreenInnerProps) => {
  const openPath = useOpenPath();
  const seamailCreateFormRef = useRef<FormikProps<SeamailFormValues>>(null);
  const seamailPostFormRef = useRef<FormikProps<PostContentData>>(null);
  const pendingContentEnabled = usePendingContentEnabled();
  const {disruptionDetected} = useSwiftarrQueryClient();
  const fezMutation = useFezCreateMutation({offlinePrompt: pendingContentEnabled});
  const offlineSubmit = useFezOfflineSubmit('Seamail', outboxItem?.id);
  const {keyFor, clear: clearIdempotencyKey} = useIdempotencyKey();
  // Held while the queue-or-draft prompt is up, which is after the mutation has settled.
  const [offlinePrompting, setOfflinePrompting] = useState(false);
  const [seamailFormValid, setSeamailFormValid] = useState(false);
  const {asPrivilegedUser} = useElevation();
  const {commonStyles} = useStyles();
  const {currentUserID} = useSession();
  // Mirrors the participant field, which lives in the other form, so the message can @mention them.
  const [participants, setParticipants] = useState(initialUsers);
  const mentionCandidates = useMemo(
    () => getChatMentionCandidates(participants, {currentUserID, asPrivilegedUser}),
    [participants, currentUserID, asPrivilegedUser],
  );

  const initialFormValues: SeamailFormValues = {
    fezType: outboxItem?.body.fezType ?? FezType.open,
    info: '',
    initialUsers,
    maxCapacity: 0,
    minCapacity: 0,
    title: outboxItem?.body.title ?? route.params?.initialTitle ?? '',
    createdByTwitarrTeam: outboxItem
      ? !!outboxItem.body.createdByTwitarrTeam
      : asPrivilegedUser === PrivilegedUserAccounts.TwitarrTeam,
    createdByModerator: outboxItem
      ? !!outboxItem.body.createdByModerator
      : asPrivilegedUser === PrivilegedUserAccounts.moderator,
    createdByCommunitySupport: outboxItem
      ? !!outboxItem.body.createdByCommunitySupport
      : asPrivilegedUser === PrivilegedUserAccounts.CommunitySupport,
  };
  // The opening message of an unsent Seamail goes back into the composer.
  const initialPostValues: PostContentData | undefined = outboxItem?.body.firstPost
    ? {...outboxItem.body.firstPost, images: outboxItem.body.firstPost.images ?? []}
    : undefined;

  /**
   * Creates the seamail and its opening message in a single request. Swiftarr's
   * FezContentData.firstPost builds both server-side, so a lossy connection can no longer
   * leave behind an empty conversation the way the old create-then-post pair could (#533).
   *
   * The idempotency key is the same for as long as the same content is submitted, so sending again after
   * a request that got no answer (here, or later from the outbox) cannot create a second conversation.
   * When the server cannot be reached the Seamail can be queued or kept as a draft instead.
   */
  const onFezSubmit = useCallback(
    async (values: SeamailFormValues) => {
      const postValues = seamailPostFormRef.current?.values;
      if (!postValues) {
        logger.error('Post form ref undefined.');
        return;
      }
      const content: FezContentData = {
        ...values,
        initialUsers: values.initialUsers.map(u => u.userID),
        firstPost: {
          ...postValues,
          text: getMentionPlainText(postValues.text),
          // Whatever we picked in the SeamailCreate is what should be set in the Post.
          postAsModerator: values.createdByModerator,
          postAsTwitarrTeam: values.createdByTwitarrTeam,
          postAsCommunitySupport: values.createdByCommunitySupport,
        },
      };
      const contentData = {...content, idempotencyKey: keyFor(getFezContentFingerprint(content))};
      const forUser = values.createdByTwitarrTeam
        ? 'TwitarrTeam'
        : values.createdByModerator
          ? 'moderator'
          : values.createdByCommunitySupport
            ? 'CommunitySupport'
            : undefined;
      /**
       * Hands the Seamail to the outbox prompt, keeping the send button disabled while it is up.
       */
      const promptOffline = async (attempted: boolean) => {
        setOfflinePrompting(true);
        try {
          await offlineSubmit({fezContentData: contentData, users: values.initialUsers, attempted, forUser});
        } finally {
          setOfflinePrompting(false);
        }
      };
      if (pendingContentEnabled && disruptionDetected) {
        await promptOffline(false);
        return;
      }
      try {
        // The mutation hook caches the new chat. The create response already carries the opening post in
        // members.posts, so priming the detail cache is enough -- no appendPost, which would double the counts.
        const response = await fezMutation.mutateAsync({
          fezContentData: contentData,
          forUser,
          outboxID: outboxItem?.id,
        });
        clearIdempotencyKey();
        openPath(AppPaths.seamailChat(response.data.fezID, {asPrivilegedUser}), {mode: 'replace'});
      } catch (error) {
        // useTokenAuthMutation raises the error snackbar at the hook level, unless the outbox prompt takes
        // it from here. Either way the rejection must not escape into Formik's submit handling.
        if (error instanceof Error && isHttpConflictError(error)) {
          clearIdempotencyKey();
        }
        if (pendingContentEnabled && isUnansweredError(error)) {
          await promptOffline(true);
        }
      }
    },
    [
      fezMutation,
      openPath,
      asPrivilegedUser,
      keyFor,
      clearIdempotencyKey,
      pendingContentEnabled,
      disruptionDetected,
      offlineSubmit,
      outboxItem?.id,
    ],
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
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.seamailCreateHelp())} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  // ContentPostForm doesn't cap itself, because a chat's composer spans the screen, so this one is put in the reading
  // column here.
  // AppView leaves the snackbar to this screen: drawn at the bottom of the content area, it sits
  // just above the composer and rides up with it when the keyboard opens instead of covering it.
  return (
    <AppView disableSnackbar={true}>
      <PostAsUserWarningView />
      <KeyboardAvoidingView style={commonStyles.flex} behavior={'padding'} automaticOffset>
        <View style={commonStyles.flex}>
          <ScrollingContentView isStack={true} clearBottomInset={false}>
            <SeamailCreateForm
              formRef={seamailCreateFormRef}
              onSubmit={onFezSubmit}
              initialValues={initialFormValues}
              onValidationChange={setSeamailFormValid}
              onParticipantsChange={setParticipants}
              showPostAsOptions={false}
            />
          </ScrollingContentView>
          <AppSnackbar ignoreBottomInset={true} />
        </View>
        <ContentColumnView>
          <ContentPostForm
            formRef={seamailPostFormRef}
            initialValues={initialPostValues}
            overrideSubmitting={fezMutation.isPending || offlinePrompting}
            onPress={onSubmit}
            onSubmit={onPostSubmit}
            enablePhotos={false}
            disabled={!seamailFormValid}
            mentionCandidates={mentionCandidates}
          />
        </ContentColumnView>
      </KeyboardAvoidingView>
    </AppView>
  );
};
