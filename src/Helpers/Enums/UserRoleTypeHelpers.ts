import {UserRoleType} from '#src/Enums/UserRoleType';

/**
 * Returns consumer-friendly case names.
 * Equivalent to Swift's `.label` property.
 */
const getLabel = (roleType: UserRoleType): string => {
  switch (roleType) {
    case UserRoleType.karaokemanager:
      return 'Karaoke Manager';
    case UserRoleType.shutternautmanager:
      return 'Shutternaut Manager';
    case UserRoleType.shutternaut:
      return 'Shutternaut';
    case UserRoleType.karaokeambassador:
      return 'Micro Karaoke Ambassador';
    case UserRoleType.performerselfeditor:
      return 'Shadow Event Performer Editor';
    case UserRoleType.accountmanager:
      return 'Account Manager';
    case UserRoleType.huntmanager:
      return 'Hunt Manager';
    case UserRoleType.communitysupport:
      return 'Community Support';
  }
};

/**
 * Every role case, in declaration order. Equivalent to Swift's `CaseIterable.allCases`.
 * The `typeof` filter narrows `Object.values` to `UserRoleType`. The enum used to merge with a namespace
 * of helpers, which `Object.values` would also have returned.
 */
const allCases = (): UserRoleType[] =>
  Object.values(UserRoleType).filter((value): value is UserRoleType => typeof value === 'string');

/**
 * This gives us a bit more control than direct enum access. Since the strings for UserRoleType are part of the API
 * (specifically, they're URL query values), they should be somewhat abstracted from internal representation.
 * This fn provides lazy abstraction, making it easy for API strings to get re-mapped to enum values, in the future.
 * URL Parameters that take an UserRoleType string should use this function to make a `UserRoleType` from the input.
 * Equivalent to Swift's `init(fromAPIString:)`.
 * @throws Error if the string is not a valid UserRoleType
 */
const fromAPIString = (str: string): UserRoleType => {
  const lowercased = str.toLowerCase();
  const roleType = Object.values(UserRoleType).find(value => value === lowercased) as UserRoleType | undefined;

  if (!roleType) {
    throw new Error(`Unknown UserRoleType parameter value: ${str}`);
  }

  return roleType;
};

/**
 * A failable function for turning an optional string into a UserRoleType, if the string equals one of the enum cases.
 * Equivalent to Swift's `init?(fromString:)`.
 * @returns UserRoleType if the string is valid, undefined otherwise
 */
const fromString = (str: string | null | undefined): UserRoleType | undefined => {
  if (!str) {
    return undefined;
  }

  const lowercased = str.toLowerCase();
  return Object.values(UserRoleType).find(value => value === lowercased) as UserRoleType | undefined;
};

/**
 * Labels, case listing, and string parsing for user roles.
 */
export const UserRoleTypeHelpers = {
  getLabel,
  allCases,
  fromAPIString,
  fromString,
} as const;
