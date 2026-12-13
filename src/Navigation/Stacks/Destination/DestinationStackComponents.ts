import type {MainStackParamList} from '#src/Navigation/Stacks/Main/MainStackComponents';

/**
 * The stack inside each hidden destination tab: every drawer destination screen plus the common screens, the Main
 * stack's screens without Today (Layout.md section 7.2).
 */
export type DestinationStackParamList = Omit<MainStackParamList, 'MainScreen'>;
