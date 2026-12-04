import {FezChatCategory, FezType} from '#src/Enums/FezType';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';

/**
 * User-facing name for a Fez type. Unlisted types are capitalized as-is.
 */
const getLabel = (fezType?: FezType) => {
  switch (fezType) {
    case FezType.closed:
      return 'Private Chat';
    case FezType.open:
      return 'Open Chat';
    case FezType.privateEvent:
      return 'Private Event';
    case FezType.personalEvent:
      return 'Personal Event';
    default:
      if (!fezType) {
        return 'Unknown';
      }
      return fezType.charAt(0).toUpperCase() + fezType.slice(1);
  }
};

/**
 * The types that are LFGs.
 */
const lfgTypes: FezType[] = [
  FezType.activity,
  FezType.dining,
  FezType.gaming,
  FezType.meetup,
  FezType.music,
  FezType.other,
  FezType.shore,
];

/**
 * TRUE when the type is an LFG.
 */
const isLFGType = (fezType: FezType) => lfgTypes.some(t => t === fezType);

/**
 * Types that are Seamails.
 */
const seamailTypes: FezType[] = [FezType.open, FezType.closed];

/**
 * TRUE when the type is a Seamail (open or closed chat).
 */
const isSeamailType = (fezType: FezType) => seamailTypes.some(t => t === fezType);

/**
 * Types that are private or personal events.
 */
const privateEventTypes: FezType[] = [FezType.privateEvent, FezType.personalEvent];

/**
 * TRUE when the type is a private or personal event.
 */
const isPrivateEventType = (fezType: FezType) => privateEventTypes.some(t => t === fezType);

/**
 * Screen title for a chat of this type.
 */
const getChatTitle = (fezType: FezType): string => {
  if (isLFGType(fezType)) {
    return 'LFG Chat';
  } else if (isSeamailType(fezType)) {
    return 'Seamail Chat';
  } else if (isPrivateEventType(fezType)) {
    return 'Private Event Chat';
  }
  return 'Unknown Chat';
};

/**
 * Short name for the kind of chat this type belongs to, for use in sentences.
 */
const getChatTypeString = (fezType: FezType) => {
  if (isLFGType(fezType)) {
    return 'LFG';
  } else if (isSeamailType(fezType)) {
    return 'Seamail';
  } else if (isPrivateEventType(fezType)) {
    return 'Private Event';
  }
  return 'Unknown';
};

/**
 * Help screen route for a chat of this type.
 */
const getHelpRoute = (fezType: FezType) => {
  if (isLFGType(fezType)) {
    return CommonStackComponents.lfgHelpScreen;
  } else if (isSeamailType(fezType)) {
    return CommonStackComponents.seamailHelpScreen;
  } else if (isPrivateEventType(fezType)) {
    return CommonStackComponents.scheduleHelpScreen;
  }
  // Default is gonna be Seamail. MainHelp isn't part of Common and I'm not sure
  // yet if I want to do that just for this.
  return CommonStackComponents.seamailHelpScreen;
};

/**
 * Chat screen route for a Fez of this type.
 */
const getChatScreen = (fezType: FezType) => {
  if (isLFGType(fezType)) {
    return CommonStackComponents.lfgChatScreen;
  } else if (fezType === FezType.privateEvent) {
    return CommonStackComponents.privateEventChatScreen;
  }
  return CommonStackComponents.seamailChatScreen;
};

/**
 * Joined-chat types shown in the Seamail inbox. Personal Events have no chat.
 */
const chatTypes: FezType[] = [...seamailTypes, FezType.privateEvent, ...lfgTypes];

/**
 * Seamail list chat categories, in display order.
 */
const chatCategories: FezChatCategory[] = [FezChatCategory.seamail, FezChatCategory.privateEvent, FezChatCategory.lfg];

/**
 * User-facing label for a Seamail list chat category.
 */
const getChatCategoryLabel = (category: FezChatCategory) => {
  switch (category) {
    case FezChatCategory.seamail:
      return 'Seamail';
    case FezChatCategory.privateEvent:
      return 'Private Event';
    case FezChatCategory.lfg:
      return 'LFG';
  }
};

/**
 * Chat categories that may appear in the Seamail list for the given include preferences.
 */
const allowedChatCategories = (includeLfgs: boolean, includePrivateEvents: boolean): FezChatCategory[] => {
  return chatCategories.filter(category => {
    switch (category) {
      case FezChatCategory.lfg:
        return includeLfgs;
      case FezChatCategory.privateEvent:
        return includePrivateEvents;
      default:
        return true;
    }
  });
};

/**
 * Resolves Fez types to query for the Seamail list.
 * An empty selection means all allowed categories. Categories not in `allowedCategories` are ignored.
 */
const fezTypesForChatCategories = (
  categories: FezChatCategory[],
  allowedCategories: FezChatCategory[] = chatCategories,
): FezType[] => {
  const selected = categories.length > 0 ? categories : allowedCategories;
  const effective = selected.filter(c => allowedCategories.includes(c));
  const types: FezType[] = [];
  if (effective.includes(FezChatCategory.seamail)) {
    types.push(...seamailTypes);
  }
  if (effective.includes(FezChatCategory.privateEvent)) {
    types.push(FezType.privateEvent);
  }
  if (effective.includes(FezChatCategory.lfg)) {
    types.push(...lfgTypes);
  }
  return types.length > 0 ? types : [...seamailTypes];
};

/**
 * Labels, type groupings, chat routes, and Seamail chat-category logic for Fez types.
 */
export const FezTypeHelpers = {
  getLabel,
  lfgTypes,
  isLFGType,
  seamailTypes,
  isSeamailType,
  privateEventTypes,
  isPrivateEventType,
  getChatTitle,
  getChatTypeString,
  getHelpRoute,
  getChatScreen,
  chatTypes,
  chatCategories,
  getChatCategoryLabel,
  allowedChatCategories,
  fezTypesForChatCategories,
} as const;
