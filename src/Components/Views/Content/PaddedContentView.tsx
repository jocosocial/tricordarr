import React, {type PropsWithChildren, useContext, useEffect, useMemo} from 'react';
import {type StyleProp, View, type ViewStyle} from 'react-native';

import {FormLayoutContext} from '#src/Context/Contexts/FormLayoutContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('PaddedContentView.tsx');

interface PaddedContentViewProps {
  padSides?: boolean;
  padBottom?: boolean;
  padTop?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
}

/**
 * High level container used to wrap content that maybe shouldn't extend
 * to the edges of the screen. Never put one inside a FormView or around one: FormView owns form spacing.
 */
export const PaddedContentView = ({
  children,
  padBottom = true,
  padSides = true,
  padTop = false,
  style = {},
  small = true,
}: PropsWithChildren<PaddedContentViewProps>) => {
  const {commonStyles} = useStyles();
  const {insideFormView} = useContext(FormLayoutContext);
  const layout = useMemo(() => ({insidePaddedContentView: true, insideFormView: false}), []);

  useEffect(() => {
    if (__DEV__ && insideFormView) {
      logger.warn('PaddedContentView is inside a FormView; FormView owns form spacing, remove the PaddedContentView.');
    }
  }, [insideFormView]);
  const paddedContentViewStyle = [
    ...[style],
    commonStyles.flex,
    padTop ? (small ? commonStyles.paddingTopSmall : commonStyles.paddingTop) : undefined,
    padSides ? (small ? commonStyles.paddingHorizontalSmall : commonStyles.paddingHorizontal) : undefined,
    padBottom ? (small ? commonStyles.paddingBottomSmall : commonStyles.paddingBottom) : undefined,
  ];

  return (
    <FormLayoutContext.Provider value={layout}>
      <View style={paddedContentViewStyle}>{children}</View>
    </FormLayoutContext.Provider>
  );
};
