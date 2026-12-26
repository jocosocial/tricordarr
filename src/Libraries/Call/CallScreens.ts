import {RootStackComponents} from '#src/Navigation/Stacks/Root/RootStackComponents';

/**
 * The screens of a phone call: placing one, ringing, and the call itself. They sit on the root stack, above the tabs and
 * the rail, so a call covers the whole window and ending it pops back to exactly where the user was
 * (`docs/architecture/interface/tabs-and-back.md`, "Screens without tabs").
 */
export const CALL_SCREENS: readonly RootStackComponents[] = [
  RootStackComponents.krakenTalkCreateScreen,
  RootStackComponents.krakenTalkReceiveScreen,
  RootStackComponents.krakenTalkActiveCallScreen,
];

/** Whether `name` is the route name of one of the call screens. */
export const isCallScreen = (name: string | undefined): boolean =>
  name !== undefined && (CALL_SCREENS as readonly string[]).includes(name);
