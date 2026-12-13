import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React, {useMemo} from 'react';

import {ForumThreadEditForm} from '#src/Components/Forms/Forum/ForumThreadEditForm';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useForumData} from '#src/Hooks/Forum/useForumData';
import {forumDataFromModeration} from '#src/Libraries/Moderation/Content';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useForumRenameMutation} from '#src/Queries/Forum/ForumThreadMutationQueries';
import {useForumThreadQuery} from '#src/Queries/Forum/ForumThreadQueries';
import {useForumModerationQuery} from '#src/Queries/Moderation/ModerationQueries';
import {useUserProfileQuery} from '#src/Queries/User/UserQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {ForumData} from '#src/Structs/ControllerStructs';
import type {ForumThreadValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, CommonStackComponents.forumThreadEditScreen>;

/**
 * Rename screen for a forum thread. Loads the thread by ID, so it can open from a link as well as from another
 * screen. A moderator edit loads the moderation payload instead, because the public thread masks the title of a
 * quarantined one.
 */
export const ForumThreadEditScreen = (props: Props) => {
  const Loader = props.route.params.intent === 'moderate' ? ForumThreadEditModerationLoader : ForumThreadEditLoader;
  return (
    <PreRegistrationScreen helpScreen={CommonStackComponents.forumThreadHelpScreen}>
      <DisabledFeatureScreen feature={SwiftarrFeature.forums} urlPath={`/forum/${props.route.params.forumID}/edit`}>
        <Loader {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

/**
 * Loads the public thread, from the query cache when the thread screen has it, and renders the edit form.
 */
const ForumThreadEditLoader = (props: Props) => {
  const {data, error, refetch} = useForumThreadQuery(props.route.params.forumID, undefined, {
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
  const forumData = useForumData(data);
  return (
    <LoadGateView data={forumData} error={error} refetch={refetch} errorMessage={'Unable to load this forum.'}>
      {loaded => <ForumThreadEditScreenInner {...props} forumData={loaded} />}
    </LoadGateView>
  );
};

/**
 * Loads the moderation payload for the thread and renders the edit form with its unmasked title.
 */
const ForumThreadEditModerationLoader = (props: Props) => {
  const {data, error, refetch} = useForumModerationQuery(props.route.params.forumID);
  const forumData = useMemo(() => (data ? forumDataFromModeration(data) : undefined), [data]);
  return (
    <LoadGateView data={forumData} error={error} refetch={refetch} errorMessage={'Unable to load this forum.'}>
      {loaded => <ForumThreadEditScreenInner {...props} forumData={loaded} />}
    </LoadGateView>
  );
};

const ForumThreadEditScreenInner = ({route, navigation, forumData}: Props & {forumData: ForumData}) => {
  const editMutation = useForumRenameMutation();
  const {data: profilePublicData} = useUserProfileQuery();

  /**
   * Submit the renamed title, then go back. The mutation hook patches the forum caches and, for a
   * moderator rename, the forum-thread moderation cache.
   * The moderation patch uses the submitted title, not public ForumData —
   * quarantined threads return "Forum Title is under moderator review".
   */
  const onSubmit = (values: ForumThreadValues, helpers: FormikHelpers<ForumThreadValues>) => {
    editMutation.mutate(
      {
        forumID: forumData.forumID,
        name: values.title,
        categoryID: forumData.categoryID,
        moderation:
          route.params.intent === 'moderate' && profilePublicData
            ? {previousTitle: forumData.title, editor: profilePublicData.header}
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
  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <ForumThreadEditForm forumData={forumData} onSubmit={onSubmit} />
      </ScrollingContentView>
    </AppView>
  );
};
