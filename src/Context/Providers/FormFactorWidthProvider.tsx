import React, {type PropsWithChildren, useContext, useMemo} from 'react';

import {FormFactorContext, FormFactorWidthContext, PaneWidthContext} from '#src/Context/Contexts/FormFactorContext';
import {StyleContext} from '#src/Context/Contexts/StyleContext';
import {useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {createCommonStyles, createLayout} from '#src/Context/Providers/StyleProvider';
import {withContainerWidth} from '#src/Libraries/Layout/FormFactor';

interface FormFactorWidthProviderProps {
  /** The surface's measured width, or undefined before it has laid out (the window's classification applies). */
  width: number | undefined;
  /** The surface is a pane of a split view rather than a sheet, so it keeps the content column (see `PaneWidthContext`). */
  isPane?: boolean;
}

/**
 * For a contained surface (bottom sheet, menu): content inside classifies against the surface's width instead of the
 * window's, both through `useFormFactor()` and through the responsive entries of `useStyles()` (content column caps,
 * bubble and image caps, card cover). The styles are rebuilt only when the surface's width class differs from the
 * window's; otherwise the window's StyleContext is passed through.
 */
export const FormFactorWidthProvider = ({
  width,
  isPane = false,
  children,
}: PropsWithChildren<FormFactorWidthProviderProps>) => {
  const windowFormFactor = useContext(FormFactorContext);
  const windowStyles = useContext(StyleContext);
  const {theme} = useAppTheme();
  const textScale = useTextScale();
  const surfaceWidthClass =
    width === undefined ? windowFormFactor.widthClass : withContainerWidth(windowFormFactor, width).widthClass;
  const differs = surfaceWidthClass !== windowFormFactor.widthClass;

  const styles = useMemo(
    () =>
      differs
        ? {
            ...windowStyles,
            commonStyles: createCommonStyles(theme, surfaceWidthClass, textScale),
            layout: createLayout(surfaceWidthClass),
          }
        : windowStyles,
    [differs, surfaceWidthClass, textScale, theme, windowStyles],
  );

  return (
    <FormFactorWidthContext.Provider value={width}>
      <PaneWidthContext.Provider value={isPane}>
        <StyleContext.Provider value={styles}>{children}</StyleContext.Provider>
      </PaneWidthContext.Provider>
    </FormFactorWidthContext.Provider>
  );
};
