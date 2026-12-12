import type {MainStackParamList} from '#src/Navigation/Stacks/Main/MainStackComponents';

/**
 * The hidden More tab's stack hosts every drawer destination screen plus the common screens: the Main stack's screens
 * without Today (Layout.md section 7.4).
 */
export type MoreStackParamList = Omit<MainStackParamList, 'MainScreen'>;
