import React, {type PropsWithChildren} from 'react';
import {View} from 'react-native';

import {useStyles} from '#src/Context/Contexts/StyleContext';

interface ContentColumnViewProps {
  width?: 'reading' | 'wide';
}

/**
 * Centered, width-capped column. AppView already applies this to screen content; use this
 * directly where AppView cannot reach: inside a KeyboardAvoidingView, list headers, modal content.
 * A no-op on compact widths.
 */
export const ContentColumnView = ({children, width = 'reading'}: PropsWithChildren<ContentColumnViewProps>) => {
  const {commonStyles} = useStyles();
  return <View style={width === 'wide' ? commonStyles.contentColumnWide : commonStyles.contentColumn}>{children}</View>;
};
