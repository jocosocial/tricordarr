import React, {type PropsWithChildren, useContext, useMemo} from 'react';
import {ThemeProvider as PaperThemeProvider} from 'react-native-paper';

import {FormFactorContext} from '#src/Context/Contexts/FormFactorContext';
import {StyleContext} from '#src/Context/Contexts/StyleContext';
import {TextScaleContext, useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {ThemeContext} from '#src/Context/Contexts/ThemeContext';
import {createCommonStyles, createStyleDefaults} from '#src/Context/Providers/StyleProvider';
import {capTextScale} from '#src/Libraries/TextScale';

/**
 * The capped subtree: re-provides the Paper theme, the app theme, the text scale and the styles with text sizes capped
 * for chrome. Only rendered when a cap applies.
 */
const CappedTextScopeInner = ({children}: PropsWithChildren) => {
  const windowTextScale = useTextScale();
  const textScale = useMemo(() => capTextScale(windowTextScale), [windowTextScale]);
  const themeContext = useContext(ThemeContext);
  const windowStyles = useContext(StyleContext);
  const {widthClass} = useContext(FormFactorContext);

  const themeValue = useMemo(() => ({...themeContext, theme: themeContext.chromeTheme}), [themeContext]);
  const styles = useMemo(
    () => ({
      ...windowStyles,
      commonStyles: createCommonStyles(themeContext.chromeTheme, widthClass, textScale),
      styleDefaults: createStyleDefaults(textScale),
    }),
    [themeContext.chromeTheme, textScale, widthClass, windowStyles],
  );

  return (
    <PaperThemeProvider theme={themeContext.chromeTheme}>
      <ThemeContext.Provider value={themeValue}>
        <TextScaleContext.Provider value={textScale}>
          <StyleContext.Provider value={styles}>{children}</StyleContext.Provider>
        </TextScaleContext.Provider>
      </ThemeContext.Provider>
    </PaperThemeProvider>
  );
};

/**
 * Caps the text size of chrome and single-line controls (the tab bar, rail, drawer, chips) at CHROME_TEXT_SCALE_MAX,
 * so bars keep their heights while content scales fully. A pass-through at Default and at or under the cap, so it costs
 * nothing then. Follows the FormFactorWidthProvider pattern of re-providing style context for a subtree.
 */
export const CappedTextScope = ({children}: PropsWithChildren) => {
  const textScale = useTextScale();
  if (capTextScale(textScale) === textScale) {
    return <>{children}</>;
  }
  return <CappedTextScopeInner>{children}</CappedTextScopeInner>;
};
