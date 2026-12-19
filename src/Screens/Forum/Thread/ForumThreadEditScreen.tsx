import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React, {useMemo} from 'react';

import {ForumThreadEditForm} from '#src/Components/Forms/Forum/ForumThreadEditForm';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useForumData} from '#src/Hooks/Forum/useForumData';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {AppPaths} from '#src/Libraries/AppPaths';
import {forumDataFromModeration} from '#src/Libraries/Moderation/Content';
import {ForumThreadEditParamsSchema} from '#src/Navigation/RouteParams/ForumRouteParams';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useForumRenameMutation} from '#src/Queries/Forum/ForumThreadMutationQueries';
import {useForumThreadQuery} from '#src/Queries/Forum/ForumThreadQueries';
import {useForumModerationQuery} from '#src/Queries/Moderation/ModerationQueries';
import {useUserProfileQuery} from '#src/Queries/User/UserQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {RouteParamsScreen} from '#src/Screens/Checkpoint/RouteParamsScreen';
import type {ForumData} from '#src/Structs/ControllerStructs';
import type {ForumThreadValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.forumThreadEditScreen>;

/**
 * Rename screen for a forum thread. Loads the thread by ID, so it can open from a link as well as from another
 * screen. A moderator edit loads the moderation payload instead, because the public thread masks the title of a
 * quarantined one.
 */
export const ForumThreadEditScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpPath={AppPaths.forumThreadHelp()}>
      <RouteParamsScreen schema={ForumThreadEditParamsSchema} urlPath={`/forum/${props.route.params.forumID}/edit`}>
        <DisabledFeatureScreen feature={SwiftarrFeature.forums} urlPath={`/forum/${props.route.params.forumID}/edit`}>
          <ForumThreadEditLoaderByIntent {...props} />
        </DisabledFeatureScreen>
      </RouteParamsScreen>
    </PreRegistrationScreen>
  );
};

/**
 * Picks the moderator's or the author's loader from the `intent` route param.
 */
const ForumThreadEditLoaderByIntent = (props: Props) => {
  const params = useRouteParamsValue(ForumThreadEditParamsSchema);
  const Loader = params.intent === 'moderate' ? ForumThreadEditModerationLoader : ForumThreadEditLoader;
  return <Loader {...props} />;
};

/**
 * Loads the public thread, from the query cache when the thread screen has it, and renders the edit form.
 */
const ForumThreadEditLoader = (props: Props) => {
  const params = useRouteParamsValue(ForumThreadEditParamsSchema);
  const {data, error, refetch} = useForumThreadQuery(params.forumID, undefined, {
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
  const params = useRouteParamsValue(ForumThreadEditParamsSchema);
  const {data, error, refetch} = useForumModerationQuery(params.forumID);
  const forumData = useMemo(() => (data ? forumDataFromModeration(data) : undefined), [data]);
  return (
    <LoadGateView data={forumData} error={error} refetch={refetch} errorMessage={'Unable to load this forum.'}>
      {loaded => <ForumThreadEditScreenInner {...props} forumData={loaded} />}
    </LoadGateView>
  );
};

/**
 * The form for renaming a forum thread, once the thread has loaded.
 */
const ForumThreadEditScreenInner = ({navigation, forumData}: Props & {forumData: ForumData}) => {
  const params = useRouteParamsValue(ForumThreadEditParamsSchema);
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
          params.intent === 'moderate' && profilePublicData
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
