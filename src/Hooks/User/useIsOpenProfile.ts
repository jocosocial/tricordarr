import {useIsOpenDetail} from '#src/Navigation/Split/useIsOpenDetail';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';

const PROFILE_SCREENS = [CommonStackComponents.userProfileScreen];

/** For a user's row in the list pane: whether their profile is open beside it. See `useIsOpenDetail`. */
export const useIsOpenProfile = (userID: string): boolean => useIsOpenDetail(PROFILE_SCREENS, 'userID', userID);
