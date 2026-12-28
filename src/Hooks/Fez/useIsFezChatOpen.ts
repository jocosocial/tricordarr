import {useIsOpenDetail} from '#src/Navigation/Split/useIsOpenDetail';
import {useIsShownDetail} from '#src/Navigation/Split/useIsShownDetail';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';

/** Every screen that shows a fez's chat, whatever its type. */
export const FEZ_CHAT_SCREENS: readonly string[] = [
  CommonStackComponents.seamailChatScreen,
  CommonStackComponents.privateEventChatScreen,
  CommonStackComponents.lfgChatScreen,
];

/** For a chat's row in the list pane: whether the chat is open beside it, to highlight the row. See `useIsOpenDetail`. */
export const useIsFezChatOpen = (fezID: string): boolean => useIsOpenDetail(FEZ_CHAT_SCREENS, 'fezID', fezID);

/**
 * For a fez's row or card beside a detail pane: whether the user is looking at its chat right now. A chat in view marks
 * itself read, but a new message can reach the list first, so show nothing unread while this is true or the row flashes.
 * It is false for a chat under another screen, which isn't marked read. See `useIsShownDetail`.
 */
export const useIsFezChatShown = (fezID: string): boolean => useIsShownDetail(FEZ_CHAT_SCREENS, 'fezID', fezID);
