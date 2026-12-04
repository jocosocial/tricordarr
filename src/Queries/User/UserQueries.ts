import {STALE} from '#src/Libraries/Time/Time';
import {TokenAuthQueryOptionsType, useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {
  CurrentUserData,
  CurrentUserDataSchema,
  KeywordData,
  KeywordDataSchema,
  ProfilePublicData,
  ProfilePublicDataSchema,
} from '#src/Structs/ControllerStructs';
import {KeywordType} from '#src/Types';

// The Keyword queries are a good example of the most recent pattern of designing queries and mutations.

interface KeywordQueryProps {
  keywordType: KeywordType;
  options?: TokenAuthQueryOptionsType<KeywordData>;
}

export const useUserKeywordQuery = ({keywordType, options}: KeywordQueryProps) => {
  return useTokenAuthQuery<KeywordData>(`/user/${keywordType}`, {...options, schema: KeywordDataSchema});
};

export const useUserProfileQuery = (options: TokenAuthQueryOptionsType<ProfilePublicData> = {}) => {
  return useTokenAuthQuery<ProfilePublicData>('/user/profile', {
    schema: ProfilePublicDataSchema,
    staleTime: STALE.MINUTES.THIRTY,
    ...options,
  });
};

/** Endpoint, and so cache key prefix, of the current user's `CurrentUserData`. */
export const USER_WHOAMI_ENDPOINT = '/user/whoami';

export const useUserWhoamiQuery = (
  options: TokenAuthQueryOptionsType<CurrentUserData> = {staleTime: STALE.MINUTES.THIRTY},
) => {
  return useTokenAuthQuery<CurrentUserData>(USER_WHOAMI_ENDPOINT, {...options, schema: CurrentUserDataSchema});
};
