import React, {forwardRef, useMemo} from 'react';
import {ScrollView, type ScrollViewInstance, type ScrollViewProps, StyleSheet} from 'react-native';

import {useScreenBottomInset} from '#src/Context/Contexts/ScreenBottomInsetContext';

/**
 * A plain ScrollView for screens that do not need ScrollingContentView's form and column behavior. Its content scrolls
 * clear of the bottom safe-area inset (see ScreenBottomInsetContext), so the last row is not stuck under the home
 * indicator on a tablet without a bottom bar. Render it inside an `AppView`.
 */
export const AppScrollView = forwardRef<ScrollViewInstance, ScrollViewProps>(
  ({contentContainerStyle, ...props}, ref) => {
    const bottomInset = useScreenBottomInset();
    const style = useMemo(() => {
      if (!bottomInset) {
        return contentContainerStyle;
      }
      const flattened = StyleSheet.flatten(contentContainerStyle) ?? {};
      return {...flattened, paddingBottom: (Number(flattened.paddingBottom) || 0) + bottomInset};
    }, [bottomInset, contentContainerStyle]);
    return <ScrollView ref={ref} contentContainerStyle={style} {...props} />;
  },
);
