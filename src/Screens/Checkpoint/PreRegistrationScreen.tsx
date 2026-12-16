import React, {type PropsWithChildren} from 'react';

import {PreRegistrationView} from '#src/Components/Views/Static/PreRegistrationView';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';

interface PreRegistrationScreenProps extends PropsWithChildren {
  /** The path of the help screen (`AppPaths`) that the placeholder's Help button opens. */
  helpPath?: string;
  /**
   * Render the children even in pre-registration mode. Use this for screens whose endpoints
   * Swiftarr allows during pre-registration (e.g. the user's own LFGs and Private Events).
   */
  allowed?: boolean;
}

/**
 * Checkpoint that replaces its children with the PreRegistrationView while in pre-registration
 * mode, unless the screen is explicitly `allowed`.
 */
export const PreRegistrationScreen = (props: PreRegistrationScreenProps) => {
  const {preRegistrationMode} = usePreRegistration();

  if (preRegistrationMode && !props.allowed) {
    return <PreRegistrationView helpPath={props.helpPath} />;
  }

  return props.children;
};
