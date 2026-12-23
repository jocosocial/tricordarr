import type {QueryKey, UseMutationOptions} from '@tanstack/react-query';
import type {AxiosError, AxiosResponse} from 'axios';

import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useModerationCacheReducer} from '#src/Hooks/Moderation/useModerationCacheReducer';
import {useUserCacheReducer} from '#src/Hooks/User/useUserCacheReducer';
import {AppConstants} from '#src/Libraries/AppConstants';
import {createUserOnServer} from '#src/Queries/ServerAuth';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {
  type AddedUserData,
  AddedUserDataSchema,
  type ErrorResponse,
  type KeywordData,
  KeywordDataSchema,
  type UserCreateData,
  type UserPasswordData,
  type UserUsernameData,
} from '#src/Structs/ControllerStructs';
import type {KeywordAction, KeywordType} from '#src/Types';

interface KeywordMutationProps {
  action: KeywordAction;
  keywordType: KeywordType;
  keyword: string;
}

type KeywordMutationOptions = Omit<
  UseMutationOptions<AxiosResponse<KeywordData>, AxiosError<ErrorResponse>, KeywordMutationProps>,
  'mutationFn'
>;

/**
 * Add or remove an alert or mute keyword. Swiftarr returns the full updated keyword list, which
 * `useUserCacheReducer.updateKeywords` writes to that keyword type's query on success so screens read
 * the list from the query rather than keeping a local copy. A caller's `options.onSuccess` still runs
 * after the cache write.
 */
export const useUserKeywordMutation = (options: KeywordMutationOptions = {}) => {
  const {apiPost} = useSwiftarrQueryClient();
  const {updateKeywords} = useUserCacheReducer();
  const {onSuccess: callerOnSuccess, ...restOptions} = options;

  const keywordQueryHandler = async ({action, keywordType, keyword}: KeywordMutationProps) => {
    return await apiPost<KeywordData>(`/user/${keywordType}/${action}/${keyword}`, undefined, {
      schema: KeywordDataSchema,
    });
  };

  return useTokenAuthMutation(keywordQueryHandler, {
    ...restOptions,
    onSuccess: (response, variables, onMutateResult, context) => {
      updateKeywords(variables.keywordType, variables.action, variables.keyword, response.data);
      return callerOnSuccess?.(response, variables, onMutateResult, context);
    },
  });
};

interface UserPasswordMutationProps {
  userPasswordData: UserPasswordData;
}

export const useUserPasswordMutation = (options = {}) => {
  const {apiPost} = useSwiftarrQueryClient();

  const userPasswordHandler = async ({userPasswordData}: UserPasswordMutationProps) =>
    await apiPost<void, UserPasswordData>('/user/password', userPasswordData);

  return useTokenAuthMutation(userPasswordHandler, {...options, meta: {inlineRateLimitNotice: true}});
};

interface UserUsernameMutationProps {
  userUsernameData: UserUsernameData;
  userID?: string;
  /** Set by the moderate screen: its `/mod/*` views, refetched on success along with the action log. */
  moderationKeys?: QueryKey[];
}

/**
 * Change a username: the current user's own, or another user's when a moderator passes `userID`.
 * Swiftarr returns no body, so onSuccess writes the requested username to that user's cached profiles
 * and, for the current user, whoami.
 */
export const useUserUsernameMutation = (options = {}) => {
  const {apiPost} = useSwiftarrQueryClient();
  const {currentUserID} = useSession();
  const {updateUsername} = useUserCacheReducer();
  const {invalidateModerationViews} = useModerationCacheReducer();

  const userUsernameHandler = async ({userUsernameData, userID}: UserUsernameMutationProps) => {
    let url = '/user/username';
    if (userID) {
      url = `/user/${userID}/username`;
    }
    return await apiPost<void, UserUsernameData>(url, userUsernameData);
  };

  return useTokenAuthMutation(userUsernameHandler, {
    ...options,
    onSuccess: async (_response, {userUsernameData, userID, moderationKeys}) => {
      const targetUserID = userID ?? currentUserID;
      if (targetUserID) {
        updateUsername(targetUserID, userUsernameData.username);
      }
      if (moderationKeys) {
        await invalidateModerationViews(moderationKeys);
      }
    },
  });
};

/**
 * Create an account on an explicit server, independent of the active session.
 */
export const useUserCreateMutation = (options = {}) => {
  const {appConfig} = useConfig();

  const userCreateHandler = async ({
    serverUrl,
    username,
    password,
    verification,
    agreeToTerms,
  }: UserCreateData & {serverUrl: string}) =>
    await createUserOnServer(
      serverUrl,
      AppConstants.urlPrefix,
      {username, password, verification, agreeToTerms},
      appConfig.apiClientConfig.mutationTimeout,
    );

  return useTokenAuthMutation(userCreateHandler, {...options, meta: {inlineRateLimitNotice: true}});
};

interface UserAddMutationProps {
  username: string;
  password: string;
}

/**
 * Create an alternate account owned by the current user (POST /user/add). Swiftarr returns the new
 * user's id and username but does not log it in; the caller signs in with the same credentials.
 */
export const useUserAddMutation = (options = {}) => {
  const {apiPost} = useSwiftarrQueryClient();

  const userAddHandler = async ({username, password}: UserAddMutationProps) =>
    await apiPost<AddedUserData, UserAddMutationProps>(
      '/user/add',
      {username, password},
      {schema: AddedUserDataSchema},
    );

  return useTokenAuthMutation(userAddHandler, options);
};
