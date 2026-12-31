import React, {
  forwardRef,
  type PropsWithChildren,
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type RefreshControlProps,
  type ScrollViewInstance,
  type StyleProp,
  StyleSheet,
  View,
  type ViewInstance,
  type ViewStyle,
} from 'react-native';
import {KeyboardAwareScrollView, type KeyboardAwareScrollViewRef} from 'react-native-keyboard-controller';

import {ContentColumnContext, useContentColumn} from '#src/Context/Contexts/ContentColumnContext';
import {useScreenBottomInset} from '#src/Context/Contexts/ScreenBottomInsetContext';
import {ScrollLockContext} from '#src/Context/Contexts/ScrollLockContext';
import {ScrollToViewContext} from '#src/Context/Contexts/ScrollToViewContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';

// What a scroll container that took the cap over tells its children: capped, with nothing left to claim.
const withinColumn = {isWithinContentColumn: true};

/** Room left above a view that is scrolled to, so the user also sees what it follows. */
const SCROLL_TO_VIEW_OFFSET = 120;

interface ScrollingContentViewProps {
  /** Whether a navigation header sits above. False adds a top margin, for the few screens without one. */
  isStack: boolean;
  refreshControl?: React.ReactElement<RefreshControlProps> | undefined;
  // Put a big margin at the bottom in case there's a FAB covering up View contents
  // that we care about.
  overScroll?: boolean;
  onScroll?: ((event: NativeSyntheticEvent<NativeScrollEvent>) => void) | undefined;
  onLayout?: ((event: LayoutChangeEvent) => void) | undefined;
  style?: StyleProp<ViewStyle>;
  /** Extra clearance between the focused input's caret and the keyboard. The default keeps a form row's error line in view. */
  bottomOffset?: number;
  /**
   * Pad the content's end by the bottom safe-area inset on a tablet without a bottom bar, so it rests clear of the
   * home indicator and scrolls under it. Pass false where a composer pinned below this view already clears the inset.
   */
  clearBottomInset?: boolean;
  /**
   * Content that scrolls with the rest but spans the whole scroll view, such as a section band, instead of the
   * content column. Only matters where the column is capped (a tablet); it is just the first child elsewhere.
   */
  fullWidthHeader?: React.ReactNode;
}

/**
 * View container for app content that scrolls. Also do some formatting to look good.
 * Accepts a single element as a child.
 *
 * Keyboard avoidance (issue #573): this used to sit inside a global
 * KeyboardAvoidingView in AppView, plus its own `automaticallyAdjustKeyboardInsets`
 * — two systems compensating for the same keyboard on iOS. Now that the global KAV
 * is gone, this renders `KeyboardAwareScrollView` directly, which is why
 * `automaticallyAdjustKeyboardInsets` was removed: stacking it back on top of
 * KeyboardAwareScrollView would double the scroll distance again.
 *
 * On medium and expanded widths inside a capping AppView it takes the content column cap over: the cap goes
 * on the scroll view's contentContainerStyle, so the scroll view itself spans the window and its scroll
 * indicator sits at the window edge instead of the column edge. See ContentColumnContext.claimColumn.
 *
 * It can be locked by a scroller nested inside it (see `useScrollLock`), so a drag that starts in the
 * nested scroller does not carry over to this one when the nested one runs out of content.
 *
 * Anything inside it can ask to be scrolled to (see `useScrollToView`).
 */
export const ScrollingContentView = forwardRef<ScrollViewInstance, PropsWithChildren<ScrollingContentViewProps>>(
  (
    {
      children,
      isStack,
      refreshControl,
      overScroll = false,
      onScroll,
      onLayout,
      style,
      bottomOffset,
      clearBottomInset = true,
      fullWidthHeader,
    },
    ref,
  ) => {
    const {commonStyles, styleDefaults} = useStyles();
    const column = useContentColumn();
    const {claimColumn, contentWidth} = column;
    const screenBottomInset = useScreenBottomInset();
    const bottomInset = clearBottomInset ? screenBottomInset : 0;
    // Claimed in a layout effect so AppView lets its wrapper go full width before the first paint.
    useLayoutEffect(() => claimColumn?.(), [claimColumn]);
    const [scrollLocked, setScrollLocked] = useState(false);
    const lockScroll = useCallback(() => setScrollLocked(true), []);
    const unlockScroll = useCallback(() => setScrollLocked(false), []);
    const scrollLock = useMemo(() => ({lockScroll, unlockScroll, canLock: true}), [lockScroll, unlockScroll]);

    const scrollViewRef = useRef<ScrollViewInstance>(null);
    const contentRef = useRef<ViewInstance>(null);
    useImperativeHandle(ref, () => scrollViewRef.current as ScrollViewInstance, []);
    const scrollToView = useCallback((view: ViewInstance) => {
      if (contentRef.current) {
        view.measureLayout(contentRef.current, (_x, y) =>
          scrollViewRef.current?.scrollTo({y: Math.max(0, y - SCROLL_TO_VIEW_OFFSET), animated: false}),
        );
      }
    }, []);

    const hasHeader = fullWidthHeader !== undefined && fullWidthHeader !== null;
    const columnStyle = useMemo(
      () =>
        claimColumn
          ? {
              reading: commonStyles.scrollContentColumn,
              wide: commonStyles.scrollContentColumnWide,
              document: commonStyles.scrollContentColumnDocument,
            }[contentWidth ?? 'reading']
          : undefined,
      [claimColumn, commonStyles, contentWidth],
    );
    // With a full width header the cap moves from the content container to a column below the header.
    const contentContainerStyle = useMemo(() => {
      const containerStyle = hasHeader ? undefined : columnStyle;
      return bottomInset ? {...containerStyle, paddingBottom: bottomInset} : containerStyle;
    }, [bottomInset, columnStyle, hasHeader]);
    const styles = useMemo(
      () =>
        StyleSheet.create({
          scrollView: {
            ...commonStyles.flex,
            ...(isStack ? null : commonStyles.marginTop),
            ...(overScroll ? commonStyles.overscroll : commonStyles.marginBottom),
            ...(style as ViewStyle),
          },
        }),
      [commonStyles, isStack, overScroll, style],
    );

    return (
      <KeyboardAwareScrollView
        ref={scrollViewRef as React.Ref<KeyboardAwareScrollViewRef>}
        refreshControl={refreshControl}
        onScroll={onScroll}
        // 202561116 I don't remember what this was for or why it was disabled.
        // 20260823 Login: finishing the password and tapping Login dismissed the
        // keyboard without firing the button (ScrollView default is "never").
        // Forgot Password and other form screens in this view have the same miss.
        keyboardShouldPersistTaps={'handled'}
        bottomOffset={bottomOffset ?? styleDefaults.marginSize * 2}
        contentContainerStyle={contentContainerStyle}
        scrollEnabled={!scrollLocked}
        scrollsToTop={false}>
        <ContentColumnContext.Provider value={claimColumn ? withinColumn : column}>
          <ScrollLockContext.Provider value={scrollLock}>
            <ScrollToViewContext.Provider value={scrollToView}>
              {hasHeader ? (
                <>
                  {fullWidthHeader}
                  <View style={columnStyle}>
                    <View ref={contentRef} style={styles.scrollView} onLayout={onLayout}>
                      {children}
                    </View>
                  </View>
                </>
              ) : (
                <View ref={contentRef} style={styles.scrollView} onLayout={onLayout}>
                  {children}
                </View>
              )}
            </ScrollToViewContext.Provider>
          </ScrollLockContext.Provider>
        </ContentColumnContext.Provider>
      </KeyboardAwareScrollView>
    );
  },
);
