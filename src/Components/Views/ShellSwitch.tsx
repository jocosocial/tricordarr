import React, {type ReactNode} from 'react';

import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';

interface ShellSwitchProps {
  compact?: ReactNode;
  medium?: ReactNode;
  expanded?: ReactNode;
}

/**
 * Render a structurally different tree per width class. A class with no node of its own
 * inherits from the next narrower class (expanded -> medium -> compact).
 */
export const ShellSwitch = ({compact, medium, expanded}: ShellSwitchProps) => {
  const {select} = useFormFactor();
  return <>{select({compact, medium, expanded}) ?? null}</>;
};
