import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {AppConstants} from '#src/Libraries/AppConstants';
import {createUserOnServer} from '#src/Queries/ServerAuth';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {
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

export const useUserKeywordMutation = (options = {}) => {
  const {apiPost} = useSwiftarrQueryClient();

  const keywordQueryHandler = async ({action, keywordType, keyword}: KeywordMutationProps) => {
    return await apiPost<KeywordData>(`/user/${keywordType}/${action}/${keyword}`, undefined, {
      schema: KeywordDataSchema,
    });
  };

  return useTokenAuthMutation(keywordQueryHandler, options);
};

interface UserPasswordMutationProps {
  userPasswordData: UserPasswordData;
}

export const useUserPasswordMutation = (options = {}) => {
  const {apiPost} = useSwiftarrQueryClient();

  const userPasswordHandler = async ({userPasswordData}: UserPasswordMutationProps) =>
    await apiPost<void, UserPasswordData>('/user/password', userPasswordData);

  return useTokenAuthMutation(userPasswordHandler, options);
};

interface UserUsernameMutationProps {
  userUsernameData: UserUsernameData;
  userID?: string;
}

export const useUserUsernameMutation = (options = {}) => {
  const {apiPost} = useSwiftarrQueryClient();

  const userUsernameHandler = async ({userUsernameData, userID}: UserUsernameMutationProps) => {
    let url = '/user/username';
    if (userID) {
      url = `/user/${userID}/username`;
    }
    return await apiPost<void, UserUsernameData>(url, userUsernameData);
  };

  return useTokenAuthMutation(userUsernameHandler, options);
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

  return useTokenAuthMutation(userCreateHandler, options);
};
