import {STALE} from '#src/Libraries/Time/Time';
import {type TokenAuthQueryOptionsType, useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {getUserKeywordEndpoint, USER_PROFILE_ENDPOINT, USER_WHOAMI_ENDPOINT} from '#src/Queries/User/UserCacheKeys';
import {
  type CurrentUserData,
  CurrentUserDataSchema,
  type KeywordData,
  KeywordDataSchema,
  type ProfilePublicData,
  ProfilePublicDataSchema,
} from '#src/Structs/ControllerStructs';
import type {KeywordType} from '#src/Types';

// The Keyword queries are a good example of the most recent pattern of designing queries and mutations.

interface KeywordQueryProps {
  keywordType: KeywordType;
  options?: TokenAuthQueryOptionsType<KeywordData>;
}

export const useUserKeywordQuery = ({keywordType, options}: KeywordQueryProps) => {
  return useTokenAuthQuery<KeywordData>(getUserKeywordEndpoint(keywordType), {...options, schema: KeywordDataSchema});
};

export const useUserProfileQuery = (options: TokenAuthQueryOptionsType<ProfilePublicData> = {}) => {
  return useTokenAuthQuery<ProfilePublicData>(USER_PROFILE_ENDPOINT, {
    schema: ProfilePublicDataSchema,
    staleTime: STALE.MINUTES.THIRTY,
    ...options,
  });
};

export const useUserWhoamiQuery = (
  options: TokenAuthQueryOptionsType<CurrentUserData> = {staleTime: STALE.MINUTES.THIRTY},
) => {
  return useTokenAuthQuery<CurrentUserData>(USER_WHOAMI_ENDPOINT, {...options, schema: CurrentUserDataSchema});
};
