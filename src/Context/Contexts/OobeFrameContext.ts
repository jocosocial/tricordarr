import {createContext, useContext} from 'react';

import type {OobeFrame} from '#src/Libraries/Onboarding/OobeSteps';

/**
 * How the setup stack is framed on this window (see OobeFrameView). When it is framed the frame shows the app artwork
 * and version, so a setup screen leaves its own out.
 */
export const OobeFrameContext = createContext<OobeFrame>('none');

/** Whether setup is framed on this window, and so the frame shows the artwork and version. */
export const useIsOobeFramed = () => useContext(OobeFrameContext) !== 'none';
