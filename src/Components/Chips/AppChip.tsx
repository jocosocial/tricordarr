import React from 'react';
import {Chip, type ChipProps} from 'react-native-paper';

import {CappedTextScope} from '#src/Context/Providers/CappedTextScope';

/**
 * Paper's Chip with its text size capped for chrome. A chip is a single-line control that cannot wrap, so it stops
 * growing before the content around it does. Use this instead of `Chip` directly.
 */
export const AppChip = (props: ChipProps) => (
  <CappedTextScope>
    <Chip {...props} />
  </CappedTextScope>
);
